import { spawn, spawnSync } from "node:child_process";
import {
  chownSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { tmpdir, userInfo } from "node:os";
import path from "node:path";

const DEBIAN = "/usr/lib/postgresql";

/** The folder with `initdb` and `pg_ctl`: the newest one of Debian, which leaves them out of the PATH. Everywhere else the PATH has them. */
const findPrograms = () => {
  if (!existsSync(DEBIAN)) {
    return "";
  }

  const newest = Math.max(
    0,
    ...readdirSync(DEBIAN).map((name) => Number.parseInt(name, 10) || 0),
  );

  if (newest === 0) {
    return "";
  }

  return path.join(DEBIAN, `${newest}`, "bin");
};

const isRoot = userInfo().uid === 0;

const readUser = (flag: "-g" | "-u") => {
  const { status, stdout } = spawnSync("id", [flag, "postgres"], {
    encoding: "utf8",
  });

  if (status !== 0) {
    throw new Error(
      "PostgreSQL does not run as root, and there is no user `postgres`. Run the tests as somebody else.",
    );
  }

  return Number(stdout);
};

const toProgram = (name: string, options: string[]) => {
  const program = [path.join(findPrograms(), name), ...options];

  if (!isRoot) {
    return program;
  }

  return ["runuser", "-u", "postgres", "--", ...program];
};

/** Stops the server when this process is gone. Whoever kills a test leaves no time to do it here. */
const stopLater = (home: string, stop: string[]) => {
  spawn(
    "sh",
    [
      ...[
        "-c",
        'while kill -0 "$0"; do sleep 1; done; home=$1; shift; "$@"; rm -rf "$home"',
      ],
      ...[`${process.pid}`, home, ...stop],
    ],
    { cwd: "/", detached: true, stdio: "ignore" },
  ).unref();
};

const call = (name: string, options: string[]) => {
  const [first = "", ...rest] = toProgram(name, options);

  const { status, stdout, stderr, error } = spawnSync(first, rest, {
    encoding: "utf8",
    cwd: "/",
  });

  if (status !== 0) {
    throw new Error(
      `${name} failed. ${error?.message ?? ""}\n${stdout}${stderr}`,
    );
  }
};

/** A PostgreSQL, new and empty. `stop` throws it away. */
export const startPostgres = () => {
  // Not in the checkout: it may be in a folder that the user `postgres` cannot enter.
  const home = mkdtempSync(path.join(tmpdir(), "mint-postgres-"));
  const data = path.join(home, "data");

  if (isRoot) {
    chownSync(home, readUser("-u"), readUser("-g"));
  }

  try {
    // Many servers sort by the rules of a language and not by code points. The order of IDs must not depend on it.
    call("initdb", [
      ...["-D", data, "-A", "trust", "-U", "mint", "-E", "UTF8"],
      ...["--locale=C.UTF-8", "--locale-provider=icu", "--icu-locale=en-US"],
    ]);

    // It listens in its own folder and at no port, so many can run at once. Nobody waits for the disk, because nobody needs the data later.
    const settings = [
      `-k ${home}`,
      "-c listen_addresses=''",
      "-c fsync=off",
      "-c full_page_writes=off",
    ].join(" ");

    call("pg_ctl", [
      ...["-D", data, "-o", settings, "-l", path.join(home, "log")],
      ...["-w", "start"],
    ]);

    const end = ["-D", data, "-m", "immediate", "-w", "stop"];

    stopLater(home, toProgram("pg_ctl", end));

    return {
      url: `postgres://mint@/postgres?host=${home}`,
      stop: () => {
        call("pg_ctl", end);
        rmSync(home, { recursive: true, force: true });
      },
    };
  } catch (error) {
    rmSync(home, { recursive: true, force: true });

    throw error;
  }
};
