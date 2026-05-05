# Stage 1

## REST API Design

Base URL:

```http
https://api.campus.example.com/v1
```

Required headers:

```http
Content-Type: application/json
Accept: application/json
X-Request-Id: 3f61c5d2-8f74-42c6-9b8f-352e9cbf85c4
X-Student-Id: 1042
```

`X-Student-Id` is accepted because authentication is intentionally out of scope and users are assumed pre-authorized.

## Notification Types

```json
["Placement", "Result", "Event"]
```

## 1. Fetch Notifications

```http
GET /notifications?limit=20&page=1&notification_type=Placement&is_read=false
```

Query parameters:

| Name | Type | Required | Notes |
| --- | --- | --- | --- |
| `limit` | number | No | Default `20`, max `100` |
| `page` | number | No | Default `1` |
| `notification_type` | string | No | `Placement`, `Result`, `Event` |
| `is_read` | boolean | No | Optional read-state filter |

Response `200 OK`:

```json
{
  "data": [
    {
      "id": "ntf_01HFJ8F4J8R7Z8K7T6",
      "student_id": 1042,
      "notification_type": "Placement",
      "title": "Campus Placement Drive",
      "message": "Acme Corp placement drive starts tomorrow.",
      "is_read": false,
      "created_at": "2026-05-05T09:00:00.000Z",
      "read_at": null,
      "metadata": {
        "company": "Acme Corp",
        "department": "CSE"
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 128,
    "total_pages": 7,
    "has_next": true
  }
}
```

Error responses:

| Status | Use |
| --- | --- |
| `400 Bad Request` | Invalid filters, invalid pagination |
| `422 Unprocessable Entity` | Valid JSON but unsupported enum or malformed field |
| `500 Internal Server Error` | Unexpected server failure |

## 2. Mark Notification As Read

```http
PATCH /notifications/{notification_id}/read
```

Request:

```json
{
  "student_id": 1042
}
```

Response `200 OK`:

```json
{
  "data": {
    "id": "ntf_01HFJ8F4J8R7Z8K7T6",
    "is_read": true,
    "read_at": "2026-05-05T10:12:44.000Z"
  }
}
```

`404 Not Found` is returned when the notification does not belong to the student or does not exist.

## 3. Mark All As Read

```http
PATCH /notifications/read-all
```

Request:

```json
{
  "student_id": 1042,
  "notification_type": "Placement"
}
```

`notification_type` is optional.

Response `200 OK`:

```json
{
  "data": {
    "updated_count": 37,
    "read_at": "2026-05-05T10:13:10.000Z"
  }
}
```

## 4. Create Notification

```http
POST /notifications
```

Request:

```json
{
  "student_ids": [1042, 1043, 1044],
  "notification_type": "Placement",
  "title": "Interview Schedule Published",
  "message": "Round 1 interview slots are now available.",
  "metadata": {
    "company": "Acme Corp",
    "drive_id": "drv_20260505_acme"
  },
  "idempotency_key": "drive-drv_20260505_acme-round1"
}
```

Response `202 Accepted`:

```json
{
  "data": {
    "batch_id": "bat_01HFJ9K74X1R0M",
    "status": "queued",
    "accepted_count": 3
  }
}
```

Creation is asynchronous. The API validates input, writes a notification batch record, and publishes fan-out work to a queue.

## 5. Real-Time Notification Delivery

Recommended mechanism: WebSocket for app/web clients that need bidirectional lifecycle events.

Connection:

```http
GET /realtime?student_id=1042
Upgrade: websocket
```

Server event:

```json
{
  "event": "notification.created",
  "data": {
    "id": "ntf_01HFJ8F4J8R7Z8K7T6",
    "notification_type": "Placement",
    "title": "Interview Schedule Published",
    "message": "Round 1 interview slots are now available.",
    "created_at": "2026-05-05T09:00:00.000Z"
  }
}
```

For simpler deployments, Server-Sent Events can be used:

```http
GET /notifications/stream?student_id=1042
```

WebSocket is preferred because the platform may later support delivery receipts, reconnect acknowledgements, client presence, and backpressure signals.

# Stage 2

## Database Choice

Use PostgreSQL as the system of record.

Reasons:

- Strong consistency for read status updates.
- Mature indexing and partitioning for millions of rows.
- Efficient filtered pagination using composite and partial indexes.
- JSONB support for notification metadata without giving up relational guarantees.
- Operationally familiar and easy to scale with read replicas, partitioning, and connection pooling.

Redis is used as a cache and real-time fan-out helper, not as the primary database.

## Schema Design

```sql
CREATE TYPE notification_type AS ENUM ('Placement', 'Result', 'Event');

CREATE TABLE notification_batches (
  id UUID PRIMARY KEY,
  idempotency_key TEXT NOT NULL UNIQUE,
  notification_type notification_type NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE notifications (
  id UUID PRIMARY KEY,
  batch_id UUID NOT NULL REFERENCES notification_batches(id),
  student_id BIGINT NOT NULL,
  notification_type notification_type NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}',
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at TIMESTAMPTZ,
  delivery_status TEXT NOT NULL DEFAULT 'pending',
  UNIQUE (batch_id, student_id)
);
```

For high-scale deployments, partition `notifications` by month on `created_at` or hash partition by `student_id` if the dominant access pattern is always user-specific.

## Indexing Strategy

```sql
CREATE INDEX idx_notifications_student_created_desc
ON notifications (student_id, created_at DESC);

CREATE INDEX idx_notifications_student_type_created_desc
ON notifications (student_id, notification_type, created_at DESC);

CREATE INDEX idx_notifications_unread_student_created_desc
ON notifications (student_id, created_at DESC)
WHERE is_read = false;

CREATE INDEX idx_notifications_type_created_desc
ON notifications (notification_type, created_at DESC);

CREATE INDEX idx_notifications_batch_student
ON notifications (batch_id, student_id);
```

Use partial indexes for unread queries because unread rows are usually a smaller, hotter subset.

## Sample Queries

Fetch notifications:

```sql
SELECT id, student_id, notification_type, title, message, is_read, created_at, read_at, metadata
FROM notifications
WHERE student_id = $1
  AND ($2::notification_type IS NULL OR notification_type = $2)
ORDER BY created_at DESC
LIMIT $3 OFFSET (($4 - 1) * $3);
```

Mark one as read:

```sql
UPDATE notifications
SET is_read = true, read_at = now()
WHERE id = $1
  AND student_id = $2
  AND is_read = false
RETURNING id, is_read, read_at;
```

Mark all as read:

```sql
UPDATE notifications
SET is_read = true, read_at = now()
WHERE student_id = $1
  AND is_read = false
  AND ($2::notification_type IS NULL OR notification_type = $2);
```

Create notifications from a batch:

```sql
INSERT INTO notifications (
  id, batch_id, student_id, notification_type, title, message, metadata
)
SELECT gen_random_uuid(), $1, unnest($2::bigint[]), $3, $4, $5, $6::jsonb
ON CONFLICT (batch_id, student_id) DO NOTHING;
```

## Scaling Challenges And Solutions

High write volume:

- Use Kafka or RabbitMQ to fan out large batches asynchronously.
- Bulk insert notifications instead of one row per request loop.
- Apply idempotency using `idempotency_key` and `(batch_id, student_id)`.

Hot user reads:

- Cache first page and unread counts in Redis.
- Invalidate cache on new notification and read-state updates.
- Use read replicas for list APIs.

Large table size:

- Partition by `created_at` for retention and archival.
- Partition or shard by `student_id` for user-specific scale.
- Archive old read notifications to cold storage.

Connection pressure:

- Use PgBouncer.
- Keep request queries bounded with max `limit`.
- Avoid expensive `COUNT(*)` on every request; use approximate counts or cached counters when scale demands it.

# Stage 3

Slow query:

```sql
SELECT *
FROM notifications
WHERE studentID = 1042 AND isRead = false
ORDER BY createdAt ASC;
```

## 1. Why It Is Slow

- The query uses all columns via `SELECT *`, increasing I/O and network cost.
- If no composite index exists, PostgreSQL must scan many rows for `studentID`.
- A single-column index on `studentID` still may require filtering `isRead` and sorting by `createdAt`.
- Sorting unread rows becomes expensive as the table grows.
- Mixed naming such as `studentID`, `isRead`, and `createdAt` may differ from actual snake_case schema names.

## 2. Optimized Query

```sql
SELECT id, notification_type, title, message, created_at, metadata
FROM notifications
WHERE student_id = 1042
  AND is_read = false
ORDER BY created_at ASC
LIMIT 50;
```

## 3. Proper Indexes

Best general unread index:

```sql
CREATE INDEX idx_notifications_unread_student_created_asc
ON notifications (student_id, created_at ASC)
WHERE is_read = false;
```

If type filtering is common:

```sql
CREATE INDEX idx_notifications_unread_student_type_created_asc
ON notifications (student_id, notification_type, created_at ASC)
WHERE is_read = false;
```

Why this works:

- `student_id` narrows to one student.
- Partial predicate `WHERE is_read = false` keeps the index small.
- `created_at ASC` supports the requested order without an extra sort.

## 4. Why Indexing Every Column Is Bad

- Every write must update every affected index, slowing inserts and updates.
- Indexes consume storage and memory.
- Too many indexes confuse query planning and increase maintenance cost.
- Low-cardinality columns, such as plain booleans, often make poor standalone indexes.
- Unused indexes add cost without improving real workloads.

Indexes should match proven query patterns, not every field.

## 5. Students With Placement Notifications In Last 7 Days

```sql
SELECT DISTINCT student_id
FROM notifications
WHERE notification_type = 'Placement'
  AND created_at >= now() - interval '7 days';
```

Helpful index:

```sql
CREATE INDEX idx_notifications_type_created_student
ON notifications (notification_type, created_at DESC, student_id);
```

# Stage 4

Problem: notifications are fetched on every page load, causing database overload.

## Redis Caching

Cache keys:

```text
notifications:student:1042:type:Placement:page:1:limit:20
notifications:student:1042:unread_count
```

Benefits:

- Reduces repeated DB reads for hot users.
- Very fast first-page loads.
- Useful for unread counters and top priority lists.

Tradeoffs:

- Requires invalidation on create and read updates.
- Stale data is possible if TTLs or invalidation are wrong.
- Adds infrastructure and operational complexity.

Recommended policy: cache only first few pages and unread counts with short TTLs, then invalidate on writes.

## Lazy Loading And Pagination

Benefits:

- Prevents loading thousands of notifications at once.
- Improves mobile performance.
- Bounds database work using `LIMIT`.

Tradeoffs:

- Offset pagination becomes slower for deep pages.
- Cursor pagination is better at high scale but slightly more complex.

Recommended improvement:

```http
GET /notifications?limit=20&cursor=2026-05-05T09:00:00.000Z
```

Use cursor pagination for production traffic and page pagination for simple external evaluation APIs.

## WebSockets

Benefits:

- Avoids polling on every page load.
- Delivers new notifications immediately.
- Supports delivery acknowledgements.

Tradeoffs:

- Requires connection lifecycle management.
- Needs horizontal scaling with Redis Pub/Sub, Kafka, or a dedicated gateway.
- Requires reconnection and missed-message recovery.

## Read Replicas

Benefits:

- Moves read load away from the primary database.
- Useful for list APIs and historical browsing.

Tradeoffs:

- Replica lag can show stale read state.
- Writes must still go to the primary.
- More database topology complexity.

## Queue Systems

Benefits:

- Absorbs spikes during large campus-wide sends.
- Enables retries, dead-letter queues, and worker autoscaling.
- Decouples API latency from delivery work.

Tradeoffs:

- Eventual consistency.
- Requires idempotency.
- Adds monitoring requirements for queue depth and failure rates.

# Stage 5

Current pseudo-code:

```python
for student_id in student_ids:
    send_email()
    save_to_db()
    push_to_app()
```

## 1. Issues

- Sequential processing is too slow for large batches.
- A failure midway creates partial delivery with no clean recovery.
- Email, DB save, and push delivery are tightly coupled.
- No retry policy exists.
- No dead-letter queue exists.
- No idempotency means retries can create duplicate notifications.
- No observability exists for batch status, failed recipients, or delivery latency.

## 2. Reliable Redesign

Use Kafka for very high throughput or RabbitMQ for simpler routing and retry semantics. Kafka is preferred when millions of notifications and replayable streams are required.

Flow:

1. API validates the request and creates a `notification_batches` row.
2. API publishes `NotificationBatchCreated` to Kafka.
3. Fan-out workers consume the batch and bulk-create per-student notification rows.
4. Workers publish `NotificationCreated` events per notification or per chunk.
5. Email workers and push workers consume delivery events independently.
6. Failed delivery attempts retry with exponential backoff.
7. Exhausted attempts move to a dead-letter queue.
8. Every operation uses idempotency keys.

## 3. Should DB Save And Email Happen Together?

They should happen separately.

The database save is the durable source of truth and must happen before external delivery. Email is an external side effect that can fail, timeout, or be rate-limited. If they happen in one loop or one transaction, the system becomes slow and fragile.

Recommended order:

1. Persist batch and notification rows.
2. Publish delivery events using the outbox pattern.
3. Send email and push notifications asynchronously.
4. Record delivery status independently.

Use the transactional outbox pattern so database writes and event publication remain reliable.

## 4. Improved Pseudocode

```python
def create_notification_batch(request):
    request_id = request.headers["X-Request-Id"]
    logger.info("notification_batch.create.received", request_id=request_id)

    validate(request.body)

    batch = db.transaction(lambda tx: create_batch_and_outbox_event(
        tx=tx,
        idempotency_key=request.body["idempotency_key"],
        notification_type=request.body["notification_type"],
        title=request.body["title"],
        message=request.body["message"],
        metadata=request.body.get("metadata", {}),
        student_ids=request.body["student_ids"]
    ))

    logger.info("notification_batch.create.queued", batch_id=batch.id, request_id=request_id)
    return {"batch_id": batch.id, "status": "queued"}


def fanout_worker(message):
    batch_id = message["batch_id"]
    logger.info("notification_batch.fanout.started", batch_id=batch_id)

    batch = db.get_batch(batch_id)

    for chunk in chunks(batch.student_ids, 1000):
        db.transaction(lambda tx: bulk_insert_notifications_and_outbox_events(
            tx=tx,
            batch=batch,
            student_ids=chunk,
            idempotency_key_prefix=batch.id
        ))

    logger.info("notification_batch.fanout.completed", batch_id=batch_id)


def delivery_worker(event):
    notification_id = event["notification_id"]
    channel = event["channel"]
    idempotency_key = f"{notification_id}:{channel}"

    if db.delivery_already_succeeded(idempotency_key):
        logger.info("notification_delivery.skipped_duplicate", notification_id=notification_id, channel=channel)
        return

    try:
        logger.info("notification_delivery.started", notification_id=notification_id, channel=channel)
        provider.send(event)
        db.mark_delivery_succeeded(idempotency_key)
        logger.info("notification_delivery.succeeded", notification_id=notification_id, channel=channel)
    except TemporaryProviderError as error:
        retry_with_backoff(event)
        logger.error("notification_delivery.retry_scheduled", notification_id=notification_id, error=str(error))
    except PermanentProviderError as error:
        send_to_dead_letter_queue(event)
        db.mark_delivery_failed(idempotency_key, str(error))
        logger.error("notification_delivery.failed_permanent", notification_id=notification_id, error=str(error))
```

# Stage 6

## Node.js Code

The data is assumed to already be fetched from storage.

```js
const PRIORITY_RANK = {
  Placement: 3,
  Result: 2,
  Event: 1
};

function getTopUnreadNotifications(notifications, topN = 10) {
  return notifications
    .filter((notification) => notification.isRead === false)
    .sort((left, right) => {
      const priorityDiff =
        (PRIORITY_RANK[right.notificationType] ?? 0) -
        (PRIORITY_RANK[left.notificationType] ?? 0);

      if (priorityDiff !== 0) {
        return priorityDiff;
      }

      return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
    })
    .slice(0, topN);
}

const top10 = getTopUnreadNotifications(notifications, 10);
```

## Maintaining Top N Efficiently With Continuous Incoming Data

For a single user session, maintain a bounded min-heap of size `N`.

- Compare by priority first, then timestamp.
- Insert incoming unread notifications into the heap.
- If heap size exceeds `N`, remove the lowest-ranked notification.
- When a notification is marked read, remove it or lazily skip it during read.
- Periodically reconcile with the backend to recover from missed events.

At platform scale, store per-user top unread IDs in Redis sorted sets:

```text
ZADD notifications:student:1042:top_unread score notification_id
ZREVRANGE notifications:student:1042:top_unread 0 9
```

Score can be derived from priority and timestamp:

```text
score = priority_rank * 1_000_000_000_000_000 + unix_timestamp_ms
```

# Stage 7

## Frontend Stack

- React with Vite
- Material UI
- Axios
- Responsive grid and table/list views
- Error, loading, empty, read, and unread states

Evaluation API:

```http
GET http://20.207.122.201/evaluation-service/notifications
```

Supported query params:

```text
limit
page
notification_type
```

## Folder Structure

```text
frontend/
  package.json
  vite.config.js
  index.html
  src/
    App.jsx
    main.jsx
    api/
      notificationsApi.js
    components/
      NotificationCard.jsx
      NotificationFilters.jsx
      NotificationList.jsx
      PaginationBar.jsx
    pages/
      NotificationsPage.jsx
      PriorityNotificationsPage.jsx
    utils/
      priority.js
    theme.js
```

## Component Structure

- `NotificationsPage`: owns filters, pagination, fetch state, and list rendering.
- `PriorityNotificationsPage`: displays top N unread notifications using local priority sorting.
- `NotificationFilters`: type selector and page-size selector.
- `NotificationList`: responsive notification collection.
- `NotificationCard`: read/unread visual treatment.
- `PaginationBar`: page controls.
- `notificationsApi`: API client with timeout and normalized error handling.

## Code Snippets

API client:

```jsx
import axios from "axios";

const client = axios.create({
  baseURL: "http://20.207.122.201/evaluation-service",
  timeout: 10000,
  headers: {
    Accept: "application/json"
  }
});

export async function fetchNotifications({ limit, page, notificationType }) {
  const response = await client.get("/notifications", {
    params: {
      limit,
      page,
      notification_type: notificationType || undefined
    }
  });

  return response.data;
}
```

Priority utility:

```jsx
const PRIORITY_RANK = {
  Placement: 3,
  Result: 2,
  Event: 1
};

export function getTopUnreadNotifications(notifications, topN = 10) {
  return [...notifications]
    .filter((item) => !item.is_read && !item.isRead)
    .sort((left, right) => {
      const leftType = left.notification_type || left.notificationType;
      const rightType = right.notification_type || right.notificationType;
      const priorityDiff = (PRIORITY_RANK[rightType] || 0) - (PRIORITY_RANK[leftType] || 0);

      if (priorityDiff !== 0) {
        return priorityDiff;
      }

      return new Date(right.created_at || right.createdAt) - new Date(left.created_at || left.createdAt);
    })
    .slice(0, topN);
}
```

Notification card:

```jsx
import { Chip, Paper, Stack, Typography } from "@mui/material";

export function NotificationCard({ notification }) {
  const type = notification.notification_type || notification.notificationType;
  const isRead = notification.is_read ?? notification.isRead;

  return (
    <Paper variant="outlined" sx={{ p: 2, opacity: isRead ? 0.72 : 1 }}>
      <Stack spacing={1}>
        <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
          <Chip label={type} size="small" color={type === "Placement" ? "primary" : "default"} />
          <Chip label={isRead ? "Read" : "Unread"} size="small" variant={isRead ? "outlined" : "filled"} />
        </Stack>
        <Typography variant="subtitle1" fontWeight={isRead ? 500 : 700}>
          {notification.title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {notification.message}
        </Typography>
      </Stack>
    </Paper>
  );
}
```

## Backend Logging Requirement

The backend uses a custom logger and request middleware for every operation.

Required log events:

- `http.request.started`
- `http.request.completed`
- `http.request.failed`
- `notification.list.started`
- `notification.list.completed`
- `notification.mark_read.started`
- `notification.mark_all_read.completed`
- `notification.create.accepted`
- `notification.realtime.connected`

No `console.log` or built-in request logger is used. Logs are emitted as structured JSON through a custom stream-based logger.

