# Releasing

All packages have the same version. Each one has its own tag, such as `mint-v0.1.0`. A GitHub release with that tag starts `publish.yml`: it checks the version, runs every check, waits for you, and publishes the file that was checked. Nothing else publishes.

`mint` comes first, because all the others need it.

## Before a release

1. Open `examples/expo` on a real iPhone and a real Android phone, [as described here](CONTRIBUTING.md#on-a-real-phone). **Nothing is published while a line starts with `NO`,** and the lines go into [What was checked](docs/verification.md#phones). For 0.1.0 it was done an hour after the release.
2. Raise the version in every `package.json`, in the peer ranges and in the skill, and write the changelog. `pnpm verify:release` finds what does not fit.
3. Put the date in the headings of `CHANGELOG.md`. A release with `Unreleased` stops.
4. Run `pnpm check`. Merge.
5. Create the GitHub release with the tag, and approve the job. A version such as `0.2.0-beta.1` needs the prerelease box, and gets the tag `next` on npm.

A version is never used twice. A mistake gets the next patch.

## The first release

npm can trust a workflow only for a package that exists, so you publish the first version by hand.

1. Do everything in [.github/REPOSITORY_SETUP.md](.github/REPOSITORY_SETUP.md).
2. Take out the lines that say "Not published yet": in `README.md`, `docs/index.md` and the README of every package. A release with a tag stops while one is there.
3. Run `pnpm check`. It leaves every package in `.artifacts/release`, next to its checksum.
4. Publish:

   ```sh
   npm login
   for package in mint mint-hono mint-effect mint-zod mint-drizzle mint-cli mint-eslint; do
     (cd ".artifacts/release/@priemskiyyy/$package" \
       && shasum -a 256 -c SHA256SUMS \
       && npm publish ./*.tgz --access public) || break
   done
   ```

5. Let npm trust the workflow, and nothing else. This needs npm 11.15 and two-factor authentication on your account:

   ```sh
   for package in mint mint-hono mint-effect mint-zod mint-drizzle mint-cli mint-eslint; do
     npm trust github "@priemskiyyy/$package" --file publish.yml --repository priemskiyyy/mint --environment npm --allow-publish
     npm access set mfa=publish "@priemskiyyy/$package"
   done
   ```

6. Push the tags without a GitHub release, because a release would publish the same version again.

Nobody has run `publish.yml` yet. So make the second release a small one, and look for the provenance on npm.
