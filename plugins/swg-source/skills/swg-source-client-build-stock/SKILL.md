---
name: swg-source-client-build-stock
description: Use when compiling the stock SWG-Source/client-tools Win32 game client or diagnosing its SwgClient link output and DirectX graphics DLL startup. For the patched x64 client and its packaging use swg-source-client-build. For active configs and assets use swg-source-client-runtime.
---

# Build and start the stock Win32 SWG-Source client

Identify the checkout, commit and any patches before starting. The stock
SWG-Source/client-tools revision below declares Win32 and the Visual C++ v120
toolset in the game application project. Use `swg-source-client-build` for the
separate 64-bit port and patch packaging.

| Configuration | Application link output | Graphics module for rasterizer 5 |
| --- | --- | --- |
| `Release\|Win32` | `SwgClient_r.exe` | `gl05_r.dll` |
| `Optimized\|Win32` | `SwgClient_o.exe` | `gl05_o.dll` |
| `Debug\|Win32` | `SwgClient_d.exe` | `gl05_d.dll` |

The declared output directory is `src/compile/win32/SwgClient/<Configuration>/`
relative to the repository root.

1. **Compile.** Open `src/build/win32/swg.sln`, select the `SwgClient` game project
   and a Win32 configuration, and check that the declared v120 toolset and that
   project's dependencies are available. Build the application with its solution
   dependencies and inspect compiler results. If using a different toolset, record
   it as a separate build attempt.
2. **Link.** Check linker diagnostics and verify the expected executable was produced
   on this build. Inspect its machine type and the graphics DLL's machine type.
   A Win32 executable needs matching Win32 modules and dependencies.
3. **Start.** Check the launch working directory and the effective rasterizer setting.
   `Graphics::install` uses a relative DLL name and chooses its suffix from
   `DEBUG_LEVEL` (0 release, 1 optimized, 2 debug). It maps rasterizer 4 to 5 and
   recognizes 5 through 7. For a loader failure check the chosen module, its
   dependencies and the `GetApi` export. A loaded DLL is one milestone. The engine
   then calls `GetApi` and checks the returned API.
4. **Check game data.** Use `swg-source-client-runtime` to confirm which config,
   archives and loose assets the executable reads. Use a normal startup and an
   observation of the expected content as distinct evidence from a successful link
   or graphics initialization.

## Source and verification

- SWG-Source/client-tools `ea41440e3`, `src/build/win32/swg.sln:705`, project
  entry, and `src/game/client/application/SwgClient/build/win32/SwgClient.vcxproj:4–36,57–67,79,101,128,149,172,193`,
  `ProjectConfiguration`, `ConfigurationType`, `PlatformToolset`, `OutDir`,
  `PreprocessorDefinitions` and `OutputFile`.
- At the same revision, `src/game/client/application/SwgClient/src/win32/ClientMain.cpp:126,235,347`,
  `ClientMain`, and `src/engine/client/library/clientGraphics/src/win32/Graphics.cpp:163–241`,
  `Graphics::install`. Independent lead from [swg-source-harness at b791227, stock client](https://github.com/Akilleez-QA/swg-source-harness/blob/b791227/docs/stock-client.md).

The configurations and loader code were verified by reading source. No stock client
build was attempted with v120 or a newer toolset. The emitted binaries, DLL load and
game-data startup have yet to be verified at runtime.
