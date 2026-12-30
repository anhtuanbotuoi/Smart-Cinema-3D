CREATE TABLE cinemas (
 id TEXT PRIMARY KEY, owner TEXT NOT NULL UNIQUE, title TEXT NOT NULL,
 data TEXT NOT NULL CHECK(json_valid(data)), version INTEGER NOT NULL DEFAULT 0,
 change_id TEXT UNIQUE, updated TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE members (
 cinema TEXT NOT NULL REFERENCES cinemas(id), uid TEXT NOT NULL, alias TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('admin','branch','staff','guest')),
 staff TEXT, active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)), PRIMARY KEY(cinema,uid), UNIQUE(cinema,alias)
);
--> statement-breakpoint
CREATE UNIQUE INDEX member_assignment ON members(cinema,staff) WHERE active=1 AND staff IS NOT NULL;
--> statement-breakpoint
CREATE INDEX member_access ON members(uid,active);
--> statement-breakpoint
CREATE TABLE invitations (
 token TEXT PRIMARY KEY, cinema TEXT NOT NULL REFERENCES cinemas(id), role TEXT NOT NULL CHECK(role IN ('branch','staff','guest')), staff TEXT, expires INTEGER NOT NULL, used TEXT
);
--> statement-breakpoint
CREATE TABLE journal (
 cinema TEXT NOT NULL REFERENCES cinemas(id), seq INTEGER NOT NULL, req TEXT NOT NULL, actor TEXT NOT NULL, role TEXT NOT NULL, action TEXT NOT NULL,
 detail TEXT NOT NULL CHECK(json_valid(detail)), at TEXT NOT NULL, PRIMARY KEY(cinema,seq), UNIQUE(cinema,req)
);
--> statement-breakpoint
CREATE TABLE posters (
 cinema TEXT NOT NULL REFERENCES cinemas(id), asset TEXT NOT NULL, picture TEXT NOT NULL, PRIMARY KEY(cinema,asset)
);
