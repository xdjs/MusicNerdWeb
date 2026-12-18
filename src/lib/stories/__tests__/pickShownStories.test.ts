import { pickShownStories } from "@/lib/stories/pickShownStories";
import type { Story } from "@/lib/stories/types";

const s = (id: string, kind: Story["kind"] = "artist") =>
    ({ id, kind, headline: "H", text: "T", source: null, imageUrl: null, cta: null }) as Story;
const ids = (stories: Story[]) => pickShownStories(stories).map(x => x.id);

describe("pickShownStories", () => {
    it("ends on the newest support story, and shows only one", () => {
        expect(ids([s("sup-new", "support"), s("a1"), s("d1", "discovery"), s("sup-old", "support"), s("a2")]))
            .toEqual(["a1", "d1", "a2", "sup-new"]);
    });

    it("shows every story, however many, then the support story", () => {
        const list = [s("a1"), s("a2"), s("a3"), s("a4"), s("a5"), s("a6"), s("a7"), s("a8"), s("d1", "discovery"), s("sup", "support")];
        expect(ids(list)).toEqual(["a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8", "d1", "sup"]);
    });

    it("shows every story when there is no support story", () => {
        const all = ["a1", "a2", "a3", "a4", "a5", "a6"];
        expect(ids(all.map(id => s(id)))).toEqual(all);
    });

    it("shows a lone support story", () => {
        expect(ids([s("sup", "support")])).toEqual(["sup"]);
    });
});
