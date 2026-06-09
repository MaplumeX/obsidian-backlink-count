export type ResolvedLinks = Record<string, Record<string, number>>;

/**
 * Counts how many distinct source notes link to each target note.
 */
export function countBacklinkSources(
	resolvedLinks: ResolvedLinks
): Map<string, number> {
	const counts = new Map<string, number>();

	for (const targets of Object.values(resolvedLinks)) {
		for (const [targetPath, linkCount] of Object.entries(targets)) {
			if (linkCount <= 0 || !targetPath.endsWith(".md")) {
				continue;
			}

			counts.set(targetPath, (counts.get(targetPath) ?? 0) + 1);
		}
	}

	return counts;
}
