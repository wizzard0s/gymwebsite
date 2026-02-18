# Contributing to Gym Website

Thank you for your interest in contributing to the Gym Website project! This document provides guidelines and instructions for contributing.

## Getting Started

1. **Fork the repository** on GitHub
2. **Clone your fork** to your local machine
3. **Create a branch** for your feature or fix:
   ```bash
   git checkout -b feature/your-feature-name
   ```

## Development Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Set up environment file:
   ```bash
   cp .env.example .env.local
   ```

3. Start development servers:
   ```bash
   # Terminal 1 - Frontend
   npm run dev

   # Terminal 2 - Backend
   npm run server:dev
   ```

## Code Standards

- **Format**: Use proper indentation (2 spaces)
- **Naming**: Use camelCase for variables/functions, PascalCase for components
- **Comments**: Add comments for complex logic
- **Linting**: Run `npm run lint` before committing
- **No console.log**: Use proper error handling instead

## Commit Guidelines

- Write clear, concise commit messages
- Use present tense: "Add feature" not "Added feature"
- Reference issues when relevant: "Fix #123"
- One logical change per commit

Example:
```
Add pagination to trainer assignments table

- Implement 20 records per page limit
- Add Previous/Next navigation buttons
- Maintain state on trainer selection change
- Fixes #456
```

## Pull Request Process

1. **Update your branch** with latest changes:
   ```bash
   git fetch origin
   git rebase origin/main
   ```

2. **Run tests** to ensure nothing broke:
   ```bash
   npm run lint
   npm run db:test
   ```

3. **Create a descriptive PR** with:
   - Clear title
   - Description of changes
   - Related issue links
   - Screenshots for UI changes

4. **Address feedback** from reviewers

5. **Rebase and squash** if needed before merge

## Areas to Contribute

### High Priority
- Bug fixes and error handling improvements
- Performance optimizations
- Security enhancements
- UI/UX improvements to the admin dashboard

### Medium Priority
- Additional currency support
- Enhanced filtering and search
- Improved error messages
- Documentation improvements

### Lower Priority
- Code refactoring
- UI theme improvements
- Additional configuration options

## Testing

Test your changes thoroughly:

1. **Database**: Run `npm run db:test` to verify connection
2. **API**: Test endpoints with a REST client (Postman, Insomnia)
3. **UI**: Test all user flows with different roles
4. **Edge Cases**: Test with edge scenarios (empty lists, large datasets)

## Reporting Issues

Report bugs with:
- Clear description of the issue
- Steps to reproduce
- Expected behavior
- Actual behavior
- Environment details (Node version, OS, etc.)
- Screenshots if applicable

## Code Review Process

- At least one maintainer review is required
- Code must pass linting and tests
- All feedback must be addressed
- Approval triggers automatic merge

## Questions?

- Check existing documentation in `/docs`
- Review README.md for architecture overview
- Check PACKAGE_SYSTEM_GUIDE.md for feature details
- Create an issue for clarification

---

Thank you for contributing to make this project better!
