"""Assemble the current Pages site and the sites preserved by numbered Git tags."""

from pathlib import Path
import posixpath
import re
import subprocess
import sys

REPO = Path(__file__).resolve().parents[1]
PUBLIC_URL = "https://flzcn.github.io/StyleRecall-site/"
ROOT_SUFFIXES = {".html", ".css", ".js", ".svg", ".ico", ".xml"}
ASSET_URL = re.compile(
    r"(?<![\w./-])(?P<absolute>" + re.escape(PUBLIC_URL) + r")?(?P<group>assets/[^/\"'\s]+/)"
)


def git(*args):
    return subprocess.check_output(["git", *args], cwd=REPO)


def public_tree(ref):
    files = {}
    for record in git("ls-tree", "-rz", ref).split(b"\0"):
        if not record:
            continue
        info, name = record.split(b"\t", 1)
        name = name.decode()
        if name.startswith("assets/") or (
            "/" not in name
            and (Path(name).suffix in ROOT_SUFFIXES or name in {".nojekyll", "CNAME", "robots.txt", "README.md"})
        ):
            mode, kind, oid = info.decode().split()
            if kind != "blob" or mode not in {"100644", "100755"}:
                raise ValueError(f"Expected a regular file at {ref}:{name}")
            files[name] = oid
    if "index.html" not in files:
        raise ValueError(f"No homepage in {ref}")
    return files


def write_blob(oid, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("wb") as stream:
        subprocess.run(["git", "cat-file", "blob", oid], cwd=REPO, stdout=stream, check=True)


def asset_groups(files):
    groups = {}
    for name, oid in files.items():
        if name.startswith("assets/"):
            group, filename = name.split("/", 2)[1:]
            groups.setdefault(f"assets/{group}/", {})[filename] = oid
    return groups


def archive(output, version, shared):
    files = public_tree(f"refs/tags/{version}")
    locations = {}
    for group, items in asset_groups(files).items():
        candidates = shared.setdefault(group, [])
        # A later site may add assets while still containing every byte of an older group.
        match = next((directory for directory, contents in candidates
                      if all(contents.get(name) == oid for name, oid in items.items())), None)
        if match is None or group == "assets/paper/":
            match = f"{version}/{group}"
            for name, oid in items.items():
                write_blob(oid, output / match / name)
            candidates.append((match, items))
        locations[group] = match

    def archive_url(match):
        directory = locations[match["group"]]
        if match["absolute"]:
            return PUBLIC_URL + directory
        return posixpath.relpath(directory, version) + "/"

    for name, oid in files.items():
        if name.startswith("assets/") or name in {"CNAME", ".nojekyll", "robots.txt"}:
            continue
        target = output / version / name
        if target.suffix not in {".html", ".css", ".js"}:
            write_blob(oid, target)
            continue
        content = git("cat-file", "blob", oid).decode("utf-8")
        content = ASSET_URL.sub(archive_url, content)
        if name == "index.html":
            content = content.replace("<head>", '<head>\n  <meta name="robots" content="noindex,follow">', 1)
            content = content.replace(f'property="og:url" content="{PUBLIC_URL}"',
                                      f'property="og:url" content="{PUBLIC_URL}{version}/"')
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(content, encoding="utf-8", newline="\n")
    print(f"{version} from {git('rev-parse', version + '^{}').decode().strip()[:12]}: "
          + ", ".join(locations.values()), flush=True)


def build(output):
    output.mkdir(parents=True, exist_ok=True)
    if any(output.iterdir()):
        raise ValueError(f"Choose an empty output directory: {output}")
    current = public_tree("HEAD")
    for name, oid in current.items():
        write_blob(oid, output / name)
    shared = {group: [(group, items)] for group, items in asset_groups(current).items()}
    versions = [tag for tag in git("tag", "--list", "v[0-9]*").decode().splitlines()
                if re.fullmatch(r"v[1-9]\d*", tag)]
    for version in sorted(versions, key=lambda tag: int(tag[1:])):
        archive(output, version, shared)


if __name__ == "__main__":
    build(Path(sys.argv[1]).resolve())
