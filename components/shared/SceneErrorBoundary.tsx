"use client";

import { Component, type ReactNode } from "react";

interface SceneErrorBoundaryProps {
  children: ReactNode;
  fallback: ReactNode;
}

interface SceneErrorBoundaryState {
  failed: boolean;
}

/**
 * Last-resort guard around 3D scenes: if a canvas component throws while
 * rendering, the page keeps working and shows the provided fallback instead.
 * (Errors inside effects are handled by the scenes' own try/catch + fallback.)
 */
export default class SceneErrorBoundary extends Component<SceneErrorBoundaryProps, SceneErrorBoundaryState> {
  state: SceneErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): SceneErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    // Keep the failure visible to developers without breaking visitors.
    console.error("3D scene failed, showing fallback:", error);
  }

  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}
