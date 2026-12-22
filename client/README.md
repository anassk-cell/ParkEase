# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.


## Redesign Architecture

The premium workspace redesign is organized around a shared design system and a reusable role-aware application shell. Existing route components, API contracts, authentication, reservation validation, MMR geo-fencing, and prediction services remain the source of truth; the visual layer is being modularized without replacing working business logic.

### 3D vehicle asset attribution

The landing-page concept vehicle uses the Khronos glTF Sample Assets **Car Concept** model, by Eric Chadwick / Darmstadt Graphics Group GmbH, licensed under **Creative Commons Attribution 4.0**. The model is loaded as a progressive enhancement; the built-in Three.js vehicle remains available as a fallback. Khronos logo nodes are omitted from the rendered scene.
