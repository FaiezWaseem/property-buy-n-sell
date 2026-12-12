# My Property Planner

A private, offline property catalogue for one person: collect listings from anywhere, compare them,
plan visits and keep notes. Expo SDK 55 (React Native 0.83), SQLite, no backend and no accounts.

## Run

    npm install
    npm run ios        # or: npm run android

A development build is required (MapLibre and zip support are native), so Expo Go will not work.
SDK 55 is used because SDK 56 and later need Xcode 26.4 or newer.

## Check

    npm run typecheck
    npm test
    npm run db:generate   # after editing src/db/schema.ts

## Layout

    src/app/          screens (Expo Router)
    src/features/     multi-step property form
    src/components/   shared UI
    src/services/     database access, media, maps, visits, notifications, backup
    src/db/           Drizzle schema and migrations
    src/lib/          area, money, filter and finance logic

## Money and place

Defaults are Karachi, Pakistan and PKR, shown as Lac, Cr and Arab (1 Cr = 100 Lac, 1 Arab = 100 Cr).
Both can be changed in Settings.

Karachi areas live in `src/data/karachiAreas.ts`. Areas you add in the app are stored with your
settings, so backups include them.

## Maps

Streets come from [OpenFreeMap](https://openfreemap.org) (OpenStreetMap data): free, no API key.
This is the one thing in the app that uses the network, and it can be turned off in Settings.
"Save this area for offline" on the Map tab downloads the visible streets. An imported `.mbtiles`
file (raster, or OpenMapTiles vector without labels) takes precedence. With neither, pins sit on a grid.

## Sample data

First launch adds five made-up Karachi properties (photos cropped from the design mockups).
Remove them in Settings, under Data.
