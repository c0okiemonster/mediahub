# Contributing to Media Hub

Thanks for your interest in contributing! This project is open to everyone.

## How to Contribute

### 1. Fork & Clone

```bash
# Fork via GitHub, then:
git clone https://github.com/YOUR_USERNAME/mediahub.git
cd mediahub
npm install
cp .env.example .env
```

### 2. Create a Branch

Always branch off `main`. Use a descriptive name:

```bash
git checkout -b feature/your-feature-name
git checkout -b fix/your-bug-fix
```

### 3. Make Your Changes

- Follow the existing code style (React functional components, Tailwind CSS, Zustand store)
- Test your changes locally with `npm run dev`
- Make sure `npm run build` passes before submitting

### 4. Commit

Write clear, concise commit messages:

```
Add subtitle search for individual episodes
Fix qBittorrent login when password contains special chars
```

### 5. Submit a Pull Request

- Push your branch to your fork
- Open a PR against `main` on this repo
- Describe what you changed and why
- Link any related issues

## PR Guidelines

- **One feature/fix per PR** - keep changes focused
- **No breaking changes** without discussion first
- **Test locally** - make sure the app builds and runs
- **Update the README** if you add a new feature or change configuration

## What to Contribute

Here are some ways you can help:

- Bug fixes
- New service integrations
- UI/UX improvements
- Mobile responsiveness fixes
- Documentation improvements
- Translations

## Reporting Issues

- Use GitHub Issues
- Include steps to reproduce for bugs
- Include browser/OS info if relevant
- Screenshots are welcome

## Code Style

- **Frontend**: React 18 with hooks, Tailwind CSS for styling, Zustand for state
- **Backend**: Express.js, ES modules (`import`/`export`)
- **Formatting**: 2-space indentation, single quotes, no semicolons optional
- Keep components small and focused
- Use existing patterns from the codebase as reference

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
