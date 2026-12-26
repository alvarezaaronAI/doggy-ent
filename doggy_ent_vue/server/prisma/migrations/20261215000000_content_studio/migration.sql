CREATE TYPE "ContentStudioKind" AS ENUM ('image', 'text');
CREATE TYPE "ContentStudioStatus" AS ENUM ('submitted', 'approved', 'changes');

CREATE TABLE "ContentStudioItem" (
    "id" TEXT NOT NULL,
    "kind" "ContentStudioKind" NOT NULL,
    "text" TEXT NOT NULL DEFAULT '',
    "width" INTEGER,
    "height" INTEGER,
    "byteSize" INTEGER NOT NULL DEFAULT 0,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "status" "ContentStudioStatus" NOT NULL DEFAULT 'submitted',
    "feedback" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ContentStudioItem_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ContentStudioItem_revision_check" CHECK ("revision" >= 1),
    CONSTRAINT "ContentStudioItem_shape_check" CHECK (
        ("kind" = 'text' AND "width" IS NULL AND "height" IS NULL AND "byteSize" = 0)
        OR ("kind" = 'image' AND "text" = '' AND "width" IS NOT NULL AND "height" IS NOT NULL
            AND "width" BETWEEN 1 AND 2400 AND "height" BETWEEN 1 AND 2400
            AND "byteSize" BETWEEN 1 AND 2097152)
    )
);

CREATE TABLE "ContentStudioImage" (
    "itemId" TEXT NOT NULL,
    "bytes" BYTEA NOT NULL,
    CONSTRAINT "ContentStudioImage_pkey" PRIMARY KEY ("itemId"),
    CONSTRAINT "ContentStudioImage_size_check" CHECK (octet_length("bytes") BETWEEN 1 AND 2097152),
    CONSTRAINT "ContentStudioImage_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "ContentStudioItem"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "ContentStudioInvite" (
    "id" INTEGER NOT NULL,
    "tokenHash" BYTEA NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ContentStudioInvite_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ContentStudioInvite_singleton_check" CHECK ("id" = 1),
    CONSTRAINT "ContentStudioInvite_hash_check" CHECK (octet_length("tokenHash") = 32)
);
