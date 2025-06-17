# PDP-UI

## Description

**Predactiv Data Platform UI** — This is a React.js-based web application that serves as the user interface for the Predactiv Data Platform.

## Prerequisites

- **Node.js** version 20  
- **pdp-ui-help** repository:
  - All help content and images are stored in a separate repository: [`pdp-ui-help`](https://github.com/sharethis-github/pdp-ui-help)
  - This repository is added as a Git submodule named `pdp-ui-help-submodule`
  - ⚠️ **Do not modify** any files inside the `pdp-ui-help-submodule`.  
    To update help content, make changes in the `pdp-ui-help` repository directly.

## Running Locally

### Step 1: Add a `.env` file with your backend API URL

Example `.env` file:

```env
VITE_API_URL=https://platform-api-dev.predactiv.com
```

### Step 2: Get npm packages

```bash
npm install
```

### Step 3: Get help content submodule  

```bash
npm run help-submodule
```

### Step 4: Start the development server

```bash
npm run dev
```

## Building and Running for Production

### Step 1: Add a `.env` file with the production API URL

Example `.env` file:

```env
VITE_API_URL=https://platform-api.predactiv.com
```

### Step 2: Get npm packages

```bash
npm install
```

### Step 3: Get help content submodule  

```bash
npm run help-submodule
```

### Step 4: Build the application

```bash
npm run build
```

### Step 5: Preview the production build locally

```bash
npm run preview
```