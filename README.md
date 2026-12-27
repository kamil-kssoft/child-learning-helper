# Child Learning App

A simple React-based educational application designed to help children learn numbers, letters, and colors through interactive exercises.

## Features

- Numbers learning (0-10 and 0-20 ranges)
- Letters learning (A-H, I-P, R-Z ranges)
- Basic colors recognition
- Optional randomization of learning sequences
- Mobile-friendly interface
- Full-screen display mode

## Getting Started

### Prerequisites

- Node.js (v20 or higher recommended)
- npm or yarn package manager

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

### Running the Application

For development:
```bash
npm start
```

```bash
npm run build
```

The application will be available at http://localhost:3000

### Building for Production

To create a production build:
```bash
npm run build
```

### Docker Support

The application can be run using Docker:
```bash
docker-compose up
```

This will build and start the application on port 3000.

## Application Structure

- `/src/components/` - React components
  - `Learn.js` - Main learning component for numbers and letters
  - `Colors.js` - Color learning component
  - `Menu.js` - Main navigation menu
- `/public/` - Static assets
- `/src/App.js` - Main application component
- `/src/index.js` - Application entry point

## Exercise flow

Shared session flow and menu settings for new exercises are documented in:

- [docs/context.md](docs/context.md)
- [ADR 0001](docs/adr/0001-exercise-design.md) — UX, audio, feedback, progress, i18n, tests
- [ADR 0002](docs/adr/0002-exercise-session-flow.md) — round start, listen replay, auto-advance, session end, navigation
- [ADR 0003](docs/adr/0003-menu-learn-quiz-settings.md) — learn/quiz `count` and `randomize` from the menu

## URL Parameters

The application supports the following URL parameters:

- `start` - Starting value for learning sequence
- `stop` - Ending value for learning sequence
- `count=1` - Learn mode: one card, tap to continue
- `count=2` … `count=6` - Quiz mode: that many answer choices
- `randomize=1` - Enable randomization of values

Examples:
- `/learn?start=0&stop=40&count=1&randomize=0` - Learn numbers from 0 to 40
- `/learn?start=A&stop=Z&count=2&randomize=1` - Quiz uppercase letters with 2 choices
- `/first-reading?count=1` - Polish first-reading course in learn mode
- `/first-reading?count=4` - Polish first-reading course in quiz mode with 4 choices

## Environment Support

The application is configured to support:
- Modern browsers (Chrome, Firefox, Safari)
- Mobile devices
- Progressive Web App capabilities

## License

This project is private and proprietary.

## Dependencies

Key dependencies include:
- React 19.0.0
- React Router DOM 7.1.1
- React Scripts 5.0.1

For a complete list of dependencies, see the `package.json` file.