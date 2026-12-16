# SQL fixtures

Copies of historical MusicNerdWeb migrations (`drizzle/`, removed in xdjs/MusicNerdWeb#1756) that
integration tests load into PGlite to exercise app code against the functions, triggers and
policies they create. They are never applied to a database. Migrations now live in
[xdjs/MusicNerdDatabase](https://github.com/xdjs/MusicNerdDatabase).
