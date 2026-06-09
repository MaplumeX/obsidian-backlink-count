import { Plugin } from "obsidian";

import { countBacklinkSources } from "./backlink-count";

const BADGE_CLASS = "backlink-count-badge";
const FILE_EXPLORER_SELECTOR =
	'.workspace-leaf-content[data-type="file-explorer"]';
const FILE_TITLE_SELECTOR = ".nav-file-title[data-path]";
const UPDATE_DELAY_MS = 100;

export default class BacklinkCountPlugin extends Plugin {
	private backlinkCounts = new Map<string, number>();
	private fileExplorerObservers = new Map<HTMLElement, MutationObserver>();
	private renderFrame: number | null = null;
	private rebuildTimer: number | null = null;
	private unloaded = false;

	onload(): void {
		this.unloaded = false;

		this.registerEvent(
			this.app.metadataCache.on("resolved", () => {
				this.queueCountRebuild();
			})
		);
		this.registerEvent(
			this.app.metadataCache.on("changed", () => {
				this.queueCountRebuild();
			})
		);
		this.registerEvent(
			this.app.vault.on("create", () => {
				this.queueCountRebuild();
			})
		);
		this.registerEvent(
			this.app.vault.on("delete", () => {
				this.queueCountRebuild();
			})
		);
		this.registerEvent(
			this.app.vault.on("rename", () => {
				this.queueCountRebuild();
			})
		);
		this.registerEvent(
			this.app.workspace.on("layout-change", () => {
				this.scheduleRender();
			})
		);

		this.app.workspace.onLayoutReady(() => {
			if (this.unloaded) {
				return;
			}

			this.rebuildCounts();
			this.scheduleRender();
		});
	}

	onunload(): void {
		this.unloaded = true;
		for (const observer of this.fileExplorerObservers.values()) {
			observer.disconnect();
		}
		this.fileExplorerObservers.clear();

		if (this.renderFrame !== null) {
			window.cancelAnimationFrame(this.renderFrame);
			this.renderFrame = null;
		}

		if (this.rebuildTimer !== null) {
			window.clearTimeout(this.rebuildTimer);
			this.rebuildTimer = null;
		}

		document.querySelectorAll(`.${BADGE_CLASS}`).forEach((badge) => {
			badge.remove();
		});
	}

	private queueCountRebuild(): void {
		if (this.rebuildTimer !== null) {
			window.clearTimeout(this.rebuildTimer);
		}

		this.rebuildTimer = window.setTimeout(() => {
			this.rebuildTimer = null;
			this.rebuildCounts();
		}, UPDATE_DELAY_MS);
	}

	private rebuildCounts(): void {
		this.backlinkCounts = countBacklinkSources(
			this.app.metadataCache.resolvedLinks
		);
		this.scheduleRender();
	}

	private refreshFileExplorerObservers(): void {
		const fileExplorers = new Set(
			document.querySelectorAll<HTMLElement>(FILE_EXPLORER_SELECTOR)
		);

		for (const [fileExplorer, observer] of this.fileExplorerObservers) {
			if (!fileExplorers.has(fileExplorer)) {
				observer.disconnect();
				this.fileExplorerObservers.delete(fileExplorer);
			}
		}

		for (const fileExplorer of fileExplorers) {
			if (this.fileExplorerObservers.has(fileExplorer)) {
				continue;
			}

			const observer = new MutationObserver(() => {
				this.scheduleRender();
			});
			observer.observe(fileExplorer, {
				childList: true,
				subtree: true
			});
			this.fileExplorerObservers.set(fileExplorer, observer);
		}
	}

	private scheduleRender(): void {
		if (this.renderFrame !== null || this.unloaded) {
			return;
		}

		this.renderFrame = window.requestAnimationFrame(() => {
			this.renderFrame = null;
			this.refreshFileExplorerObservers();
			this.renderBadges();
		});
	}

	private renderBadges(): void {
		for (const fileExplorer of this.fileExplorerObservers.keys()) {
			const fileTitles =
				fileExplorer.querySelectorAll<HTMLElement>(FILE_TITLE_SELECTOR);

			for (const fileTitle of fileTitles) {
				this.renderBadge(fileTitle);
			}
		}
	}

	private renderBadge(fileTitle: HTMLElement): void {
		const path = fileTitle.dataset.path;
		const existingBadge = fileTitle.querySelector(
			`:scope > .${BADGE_CLASS}`
		) as HTMLElement | null;

		if (!path || !path.endsWith(".md")) {
			existingBadge?.remove();
			return;
		}

		const count = this.backlinkCounts.get(path) ?? 0;
		if (count === 0) {
			existingBadge?.remove();
			return;
		}

		const badge = existingBadge ?? this.createBadge(fileTitle);
		const label = String(count);
		if (badge.textContent !== label) {
			badge.textContent = label;
		}
		badge.setAttribute(
			"aria-label",
			`${label} backlink${count === 1 ? "" : "s"}`
		);
	}

	private createBadge(fileTitle: HTMLElement): HTMLElement {
		const badge = document.createElement("span");
		badge.className = BADGE_CLASS;
		fileTitle.append(badge);
		return badge;
	}
}
