# Sync

Status: design, not implemented yet.

## Decision

The app is offline-first: it always reads and writes local data (Dexie and OPFS). The
server is a backup: the device uploads its changes, and after logging in on a new device
the user gets their meals back.

The app isn't meant to be used on two devices at the same time, so version 1 doesn't keep
them up to date with each other. The design for that is kept in the second part, in case
it's needed later.

# Version 1: backup and restore

## Data

| Value       | Where                         | Purpose                                        |
| ----------- | ----------------------------- | ---------------------------------------------- |
| outbox      | client only                   | changes not yet confirmed by the server        |
| `updatedAt` | every meal, client and server | tells which version of a meal is newer         |
| `deletedAt` | every meal, server only       | marks a deleted meal, set to the server's time |
| owner       | client only, one per device   | id of the account whose data the device holds  |

Version 1 has no `syncVersion` and no cursor. They only answer "what changed since I last
asked", and version 1 never asks that: a restore downloads everything. They're added with
the second part.

## Local changes

The meal change and its outbox entry are written in one Dexie transaction, always, also
when the user has never logged in. Entries for the same meal are merged into the latest
state. The outbox is only sent while the user is logged in to the account that owns the
local data (see [Accounts](#accounts)).

Writing every change to the outbox means there's no special step at the first login, and
no need to track which meals changed while the user was logged out.

A delete removes the meal locally at once. Its outbox entry keeps the deletion time, which
is sent as `updatedAt`.

A user may create a meal and delete it before the server has confirmed the create. The
client must still send the delete. It can't just drop both changes, because the server may
already have saved the meal and only its response was lost:

1. The client sends `PUT` for a new meal.
2. The server saves the meal, but the connection drops before the response arrives.
3. The user deletes the meal.
4. The client sends `DELETE`, and the server marks the meal as deleted.

Without step 4, the meal would stay on the server and come back when meals are downloaded.
If the `PUT` never reached the server, the `DELETE` does nothing.

An edit sets `updatedAt` to the later of the current time and the previous `updatedAt`
plus 1 ms, so a slow clock can't make a new edit older than the version it's based on.

## Upload

`PUT /meals/:id` creates or edits a meal and `DELETE /meals/:id` deletes one. A `DELETE`
sends its `updatedAt` in the request body. A photo is uploaded before the meal that refers
to it.

In one database transaction, the server:

1. Checks that the meal, if it exists, belongs to the user.
2. If the meal doesn't exist, a `PUT` creates it and a `DELETE` does nothing.
3. If it exists, the change is applied only if its `updatedAt` is newer than the stored
   one. The check is part of the write itself, so two requests can't both pass it.

A `PUT` responds with 200 and the meal as it's now stored. A `DELETE` responds with 200
and no body, also when the meal is unknown or the delete is older than the stored change:
the client has nothing to save after it. Sending the same change again is safe.

Three `updatedAt` values are involved when the response arrives:

- **sent:** the one in the request
- **outbox:** the one in the outbox entry now
- **returned:** the one in the server's response to a `PUT`

The client compares only **sent** and **outbox**:

- **Equal:** the user didn't change the meal while waiting for the server's response. The
  client saves the returned meal and removes the outbox entry. After a `DELETE` there is
  nothing to save, because the meal was already removed locally.
- **Not equal:** the user changed the meal while waiting. The client ignores the returned
  meal and keeps the entry, so the newer change is sent next.

**Returned** isn't compared with anything. It can be later than **sent** if another device
saved a newer change.

The client doesn't check whether a meal returned by `PUT` is deleted. That happens only
when an older edit reaches a meal deleted in the meantime on another device, and version 1
isn't meant for two devices at once (see [Decision](#decision)). The client learns about
the delete at its next restore.

## Deletes

A delete doesn't remove the meal on the server, it sets `deletedAt` and saves the
delete's `updatedAt`, like any other change. A delete of a meal that's already deleted
changes nothing, even with a newer `updatedAt`. An edit newer than the delete restores the
meal by clearing `deletedAt`. An older edit doesn't.

## Restore

After login, the client calls `GET /meals`, which returns all of the user's meals,
including deleted ones. For each meal, the client compares `updatedAt` with both the local
meal and its outbox entry, and the newer version wins. If the server's version wins over an
outbox entry, the entry is removed. Everything is saved in one Dexie transaction.

The device may still hold local meals when it restores, because logout doesn't remove
them. Deleted meals are returned so that such a device removes a meal deleted elsewhere;
without them it couldn't tell a deleted meal from one it simply has.

`GET /meals` returns the meals ordered by `updatedAt`, newest first.

`GET /meals` takes no cursor and isn't paginated:

- A restore happens only at login, usually on a device with no data, where a cursor would
  start at 0 and return everything anyway.
- A cursor on `updatedAt` would also miss changes that reach the server late (see
  [Why `updatedAt` is not enough](#why-updatedat-is-not-enough)).
- The response is small: about 5 meals a day for 3 years is about 5,500 meals of roughly
  250 bytes each, about 1.4 MB before compression. Photos are downloaded separately.

The query filters by user and sorts by `updatedAt`, so the server has an index on
`(user_id, updated_at)`; PostgreSQL doesn't create one for a foreign key. `PUT` and
`DELETE` look meals up by `id`, the primary key, so no other index is needed in version 1.

Photos are downloaded separately, by hash, if the device doesn't have them. A failed photo
download doesn't undo the restore and is retried later.

## Photos

Photos are stored in R2 under a key made of the user id and the content hash, so accounts
never share files. Version 1 doesn't remove photos from R2, because a deleted meal can be
restored.

## Accounts

Logging in is optional. Without it the app works the same, only without a backup.

The device stores one **owner**: the id of the account whose data it holds, in a Dexie
table. Before the first login there is no owner.

- **Login with no owner:** the account becomes the owner, the outbox starts sending and
  the restore runs. Meals created before the login are already in the outbox.
- **Login as the owner:** the outbox starts sending and the restore runs.
- **Login as another account:** nothing is sent until the user decides. The user is warned
  that the local data of the previous account will be deleted, including how many changes
  haven't been uploaded and will be lost.
  - **Confirm:** one Dexie transaction removes the meals and the outbox and sets the new
    owner. Photos are removed from OPFS after it: if the app stops in between, a photo is
    left without a meal, which is harmless, rather than a meal without its photo. Then the
    restore runs.
  - **Cancel:** the user is logged out of the new account and the local data stays as it
    was.
- **Logout** tries to upload pending changes first and doesn't remove local data. Entries
  that couldn't be sent stay in the outbox until the next login to the same account.
- **Delete all data** is a separate action: it removes local meals, photos, the outbox and
  the owner.
- An expired session is not a logout and doesn't remove anything.

## Accepted tradeoffs

- Two devices logged in at the same time don't see each other's changes until the user logs
  in again.
- If two devices edit the same meal, only the later edit is kept, even if they changed
  different fields. Which one is later depends on the devices' clocks.
- If a meal is edited on one device and deleted later on another, it stays deleted, even
  if the edit reaches the server after the delete.
- Deleted meals and their photos stay on the server.
- The device is assumed to be private. Logout doesn't remove meals, so anyone using the
  phone after it sees them.
- Logging in to another account deletes the previous account's local data, including
  changes that weren't uploaded, after a warning.
- Photos left without a meal in OPFS stay there until a local cleanup is added.

# Later: syncing several devices

Not part of version 1. It adds background downloads of changes made on other devices.

## Why `updatedAt` is not enough

| `syncVersion` | Meal      | `updatedAt` | Reached the server        |
| ------------- | --------- | ----------- | ------------------------- |
| 1             | breakfast | 08:00       | 08:01                     |
| 2             | lunch     | 12:00       | 12:01                     |
| 3             | snack     | 10:00       | 18:00 (phone was offline) |

Phone B synced at 13:00, so it has breakfast and lunch. If it later asks for changes with
`updatedAt` after 12:00, it never receives the snack, even though every clock was correct.
Asking for `syncVersion` greater than 2 returns it.

## `syncVersion` and the cursor

- **`syncVersion`**, on every meal on the server: the order in which changes were accepted.
  It's not part of the shared `Meal` contract. Existing meals get one in a migration. The
  server needs an index on `(user_id, sync_version)`.
- **User counter**, in the user row: the source of the next `syncVersion`. The server locks
  it at the start of the upload transaction and increments it if something was written.
- **Cursor**, one per account on the client: the highest `syncVersion` downloaded. It starts
  at 0 and is removed together with the local data, when the owner changes or the user
  deletes all data. Logout keeps it, like the data.

`GET /meals?since=<cursor>` returns meals with a greater `syncVersion`, ordered by it and
including deleted ones, plus the new cursor and `hasMore` for pagination. The client merges
them as in a restore and saves them and the cursor in one Dexie transaction.

The cursor is the highest `syncVersion` among the returned meals, or `since` if there are
none. It's never read from the user's counter, which another write could increment after
the meals were read.

**Only GET moves the cursor.** Cursor 5 means "I have seen everything up to 5". A PUT
response describes a single meal, so using it as a cursor would skip other meals.

## Why a counter per user

Server timestamps and database sequences are assigned before the transaction commits.
Change 42 could commit before change 41, and a device syncing in between would save
cursor 42 and never see 41. Locking the user's counter until commit makes that user's
writes happen one after another.

## Times in the future

If `updatedAt` is more than 5 minutes in the future, the server replaces it with its own
current time, so a wrong clock on one device doesn't block edits from the others. The client
saves the corrected meal from the response. If that response is lost, the retry gets a later
time and could overwrite a change made in between.

## Garbage collector

Removes meals deleted more than six months ago, counted from `deletedAt`, and their photos
in R2 if none of the user's other meals uses the same hash. `deletedAt` is the server's
time, so a delete made offline seven months ago and sent today isn't removed at once.

A device that doesn't sync for more than six months can miss a delete and keep the meal. If
the meal is then edited there, it's restored on the server. Open question: how its photo is
uploaded again.
