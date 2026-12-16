import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useDismissableMenu } from "../useDismissableMenu";

function Menu({ onClose }: { onClose: () => void }) {
    const ref = useDismissableMenu(onClose);
    return <div ref={ref}><button>Item</button></div>;
}

describe("useDismissableMenu", () => {
    afterEach(cleanup);

    it("focuses the first item and closes on Escape or a press outside, not inside", () => {
        const onClose = jest.fn();
        render(<><Menu onClose={onClose} /><p>Outside</p></>);
        expect(screen.getByRole("button", { name: "Item" })).toHaveFocus();
        fireEvent.pointerDown(screen.getByRole("button", { name: "Item" }));
        expect(onClose).not.toHaveBeenCalled();
        fireEvent.pointerDown(screen.getByText("Outside"));
        fireEvent.keyDown(document, { key: "Escape" });
        expect(onClose).toHaveBeenCalledTimes(2);
    });
});
