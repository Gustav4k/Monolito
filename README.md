# Monolito

**English** | [Português](README.pt-BR.md)

[![CI](https://github.com/Gustav4k/Monolito/actions/workflows/ci.yml/badge.svg)](https://github.com/Gustav4k/Monolito/actions/workflows/ci.yml)
[![Version](https://img.shields.io/github/v/release/Gustav4k/Monolito?label=version&color=black)](https://github.com/Gustav4k/Monolito/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/Gustav4k/Monolito/Monolito.exe?label=downloads&color=black)](https://github.com/Gustav4k/Monolito/releases)
[![License: all rights reserved](https://img.shields.io/badge/license-all%20rights%20reserved-black)](LICENSE)

A black-and-white prompt maker. Each part of the prompt (role, context, goal, format, tone and limits) is a 3D block that fits into a tower.

![An idea becoming six blocks and then a finished prompt in Monolito](demo.gif)

*The wait for the AI is shortened in this demo.*

## Download

Get `Monolito.exe` from the [latest release](https://github.com/Gustav4k/Monolito/releases/latest) and open it. It runs on 64-bit Windows 10 and 11, with nothing to install.

The file isn't digitally signed, so Windows may show a warning the first time. Click "More info" and then "Run anyway".

The app speaks English and Portuguese. To switch, open **Settings** at the top of the window.

When a new version comes out, the app shows what changed and asks whether to install it now or later. All changes are in the [version history](CHANGELOG.md) (in Portuguese).

## Who does the writing

For an AI to write your prompts, have at least one of these installed and signed in:

- [Codex](https://github.com/openai/codex)
- [Claude Code](https://claude.com/claude-code)

Monolito uses your own account in them and doesn't ask for an API key. Without either one, the draft built from the blocks still works.

## Your data

**On your computer.** Your texts, history (up to 40 items) and settings are kept in `%LOCALAPPDATA%\Monolito`. There is no Monolito account and no server of ours.

**What leaves it, and when:**

| Action | What is sent | To whom |
| --- | --- | --- |
| Split into pieces | Your idea and whatever is already in the pieces | The AI you chose |
| Forge prompt | The pieces and the techniques you ticked | The AI you chose |
| Duel | The pieces and, when merging, both written versions | Codex (OpenAI) and Claude Code (Anthropic) |
| Opening the app | A request to check for a new version, repeated every minute while the app is open, with none of your text | GitHub |

If Claude Code fails or takes too long and Codex is installed, Codex gets the same request, even if you chose only Claude. How each AI handles your text follows the terms of your account with it.

You can turn off the automatic version check in Settings, under Tell me about new versions.

The window uses Microsoft Edge WebView2, a Microsoft component with its own diagnostics rules.

**How to delete it.** In History, use Delete on one item or Delete all. Clear all empties the fields on screen. To leave nothing behind, close the app and delete the `%LOCALAPPDATA%\Monolito` folder. This doesn't delete what was already sent to the AIs.

Found a security problem? See [how to report it privately](SECURITY.md) (in Portuguese).

## Development

You need the .NET 11 SDK and Node.

- `dotnet run --project app` opens the app.
- `node --test "testes/*.test.mjs"` runs the tests.
- `blender -b -P blender/build.py` rebuilds the 3D pieces.

To release a version, raise `<Version>` in `app/Monolito.csproj`, add the new entry at the top of `novidades.json`, run `node publicar.mjs --so-montar` to rebuild the changelog, commit and push, then run `node publicar.mjs` with the GitHub CLI installed.

## License

All rights reserved. You can use the app for free and do whatever you like with the prompts you create, but you may not copy or reuse the code without permission. See the [license](LICENSE).

## Credits

Fonts, three.js and other components are listed in [CREDITOS.md](CREDITOS.md).
