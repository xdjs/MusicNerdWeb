import type { z } from "zod";
import type { storySchema } from "@/lib/stories/schemas";

export type Story = z.infer<typeof storySchema>;

/** An artist's stories, newest first, and whether more are being generated. */
export interface ArtistStories {
    stories: Story[];
    generating: boolean;
}
