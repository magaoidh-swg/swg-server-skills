---
name: swg-source-client-build
description: Use when compiling or packaging the patched SWG-Source (NGE) 64-bit client, checking fresh link outputs or mounting its swgsource_3.0.tre patch archive. Use swg-source-client-build-stock for the stock Win32 client and swg-source-client-runtime for effective settings and asset lookup.
---

# Building the 64-bit SWG-Source client

The 64-bit client is a patched tree, and a built copy still needs an archive that is
not in the stock game. Two facts decide whether the result can log into an SWG-Source
server with the data that server expects:

- **A finished build is the new files listed below.** `swg_x64.proj` builds every
  project with `ContinueOnError="true"`, so the process can exit 0 after a project
  failed to compile or link.
- **The client also needs `swgsource_3.0.tre`.** That file is SWG Source's own patch
  archive. It is not in a stock game folder. In a non-debug build a missing search
  tree does not stop the process.

Use `swg-source-client-build-stock` for stock Win32 compilation and `swg-client-drive`
for Windows client input.

Details and the line citations: [where the source comes from](references/where-the-source-comes-from.md),
[the build keeps going](references/the-build-keeps-going.md),
[the patch archive](references/the-patch-archive.md).

## 1. Get the 64-bit tree

Start from [SWG-Source/client-tools](https://github.com/SWG-Source/client-tools) at
commit `949451032`, then apply Malakai's patch from
[edgewoodnm/SWG-2.0-64-bit-Source](https://github.com/edgewoodnm/SWG-2.0-64-bit-Source).
`--keep-cr` matters: many files use CRLF.

```bash
git clone https://github.com/SWG-Source/client-tools.git
cd client-tools
git checkout 949451032
git am --keep-cr ../client/0001-SWG-2.0-64-bit-client.patch
```

The same commit is also in that repository as a bundle. From the `client-tools`
checkout:

```bash
git fetch ../client/swg-2.0-64bit-client.bundle swg2-x64:swg2-x64
git checkout swg2-x64
```

[SWG-Source/client-tools](https://github.com/SWG-Source/client-tools) `master`, with
no patch, is the **32-bit** client and SOE's tools for Visual Studio 2013
(`src/build/win32/swg.sln`). That tree has no `swg_x64.proj`. It is not the source
for this client.

## 2. Build

Open the **x64** Developer Command Prompt for Visual Studio 2022 (the environment
`vcvars64.bat` sets up; that script ships with Visual Studio, not in the client
repository). The README asks for that toolset (v143) and this command:

```text
msbuild src\build\win32\swg_x64.proj /t:Build
```

The first run downloads the NuGet package `Microsoft.DXSDK.D3DX` and the DirectX
Shader Compiler **v1.8.2505** into `deps_x64\` (`FetchD3dx`, `FetchDxc`).

The patched projects set `<PlatformToolset>v143</PlatformToolset>`. The README's
toolchain is Visual Studio 2022. **`/p:PlatformToolset=v145` was not tried** for
this skill, so a machine whose only toolset is newer than v143 (v145 is the case
the notes cover) has no recorded result here. The `Build` target's `MSBuild` tasks do
not put `PlatformToolset` in the properties they pass. Whether an outer
`/p:PlatformToolset=v145` overrides the `v143` inside each child project, and
whether this tree then links, is *unverified*. Whatever command you run, judge it
by the files in the next step.

## 3. Decide whether it linked

After the build, these files must exist and be newer than the build's start, under
`src\compile\x64\`:

| File |
|---|
| `SwgClient\Release\SwgClient_r.exe` |
| `Direct3d12\Release\gl12_r.dll` |
| `Direct3d9\Release\gl05_r.dll` |
| `Direct3d9_ffp\Release\gl06_r.dll` |
| `Direct3d9_vsps\Release\gl07_r.dll` |
| `DllExport\Release\DllExport.dll` |
| `dpvs\Release\dpvs.dll` |

Search the log for ` error ` (the space on both sides matches MSBuild's `error C`
and `error MSB` lines). The project file lists **70** projects. Two of them are
`Utility` projects and produce none of these files: `sharedFoundationTypes` and
`sharedMathArchive`. A report that an up-to-date rebuild exits 0 in seconds and
prints one line for the other 68 was not re-run for this skill: *unverified*.

`Package` still runs when `gl12_r.dll` is absent and says native DirectX 12 falls
back to D3D9On12. Treat a missing file in the table as a failed build anyway.

## 4. Package into a client folder

Packaging needs an existing client folder that already has a `client.cfg`, and a
new folder for the 64-bit copy. Pass both. The example folders below are
placeholders:

```text
msbuild src\build\win32\swg_x64.proj /t:Package /p:SwgSourceClient=C:\Games\SWG\stock /p:SwgTestClient=C:\Games\SWG\client-x64
```

`package_x64.ps1` copies `SwgClient_r.exe`, `gl05_r.dll`, `gl06_r.dll`, `gl07_r.dll`,
`gl12_r.dll` when it was built, `dxcompiler.dll`, `dxil.dll`, `dpvs.dll`,
`DllExport.dll` and `d3dx9_43.dll` into the new folder. When the 64-bit
`d3dx9_31.dll` is on the machine it copies that too, because the script says the
newer `d3dx9_43` compiler rejects syntax these shaders use.

It reads the existing folder and **writes the new folder**. It does not modify the
existing folder. The new `client.cfg` is the old one rewritten so every
`searchTree`, `searchPath` and `searchTOC` value is an absolute path into the
existing folder (quoted, so a space in the path survives). `TOCTreePath` points at
that folder. A missing source folder throws. A source folder with no `client.cfg`
is a warning and no rewritten config.

The script does not add `swgsource_3.0.tre` by itself. The line has to already be
in the source `client.cfg` (or a file it includes), or you add it to the new
`client.cfg` after packaging.

## 5. Give the client its data

Put these where the new `client.cfg` names them:

1. The stock NGE archives and their TOCs, `sku0_client.toc` through
   `sku3_client.toc`, from the reader's own legal copy of the game.
2. `swgsource_3.0.tre` from
   [SWG-Source/client-assets](https://github.com/SWG-Source/client-assets).
   **35,058,020 bytes.** SHA-256
   `ed168043d2cfa32f350c1e03b8bc2caad731f72cf3dd2df0b0035d667473e2ce`.

Mount the patch archive **above** the stock TOCs. A higher priority number is
searched first. Upstream's own `client.cfg` uses priority 8 for the tre. With
`<data>` standing for the data folder:

```ini
[SharedFile]
	TOCTreePath="<data>/"
	searchTree_00_8="<data>/swgsource_3.0.tre"
	searchTOC_03_3="<data>/sku3_client.toc"
	searchTOC_02_2="<data>/sku2_client.toc"
	searchTOC_01_1="<data>/sku1_client.toc"
	searchTOC_00_0="<data>/sku0_client.toc"
```

The `_00_` in the key is sku 0. `SwgClient` writes that form when a sku bit is set
(the base-game feature bit sets sku 0). When no sku bit is set, the keys that are
read are `searchTree8` and `searchTOC0`, with no `_00_`, and the block above is
ignored. Priority runs from 0 through `maxSearchPriority`, which defaults to 20. A
priority of 21 is never read unless that setting is raised.

**Before any launch**, check both of these:

- The file's size and SHA-256 match the values above.
- The packaged `client.cfg` has a `searchTree` line that names `swgsource_3.0.tre`
  and whose priority number is greater than every `searchTOC` priority in that file.

A missing file does not stop a non-debug client. The 64-bit patch writes
`searchTree <priority> NOT FOUND` to `SwgClient_x64_files.log` next to the
executable. That a missing archive still lets the client log in, and that one
symptom is every NPC playing its run animation, was not re-checked for this skill:
*unverified*.

## 6. Optional SWG 2.0 content

`content/client/hoth_planet.tre` from the 64-bit package is only for a server that
has the matching server modules. The README mounts it at the top of the default
priority range:

```ini
[SharedFile]
	searchTree_00_20=hoth_planet.tre
```

Priority 20 is the default maximum, so this line is read and it is searched before
`swgsource_3.0.tre` (priority 8) and the stock TOCs.
