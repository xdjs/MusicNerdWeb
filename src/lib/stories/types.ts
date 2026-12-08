import type { z } from "zod";
import type { storySchema } from "@/lib/stories/schemas";

export type Story = z.infer<typeof storySchema>;

/** An artist's current set, and whether a new one is being made. */
export interface ArtistStories {
    stories: Story[];
    regenerating: boolean;
}
