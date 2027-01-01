// tests of the shared page buttons. the component is drawn in a pretend browser and clicked like a person would.

// borrows the tools that draw a component and find things on the page.
import { render, screen } from "@testing-library/react";
// borrows the tool that clicks and presses keys like a person.
import userEvent from "@testing-library/user-event";
// borrows the component under test.
import { Pagination } from "@/components/ui/pagination";

// draws the buttons and gives back the "was pressed" function.
function draw(page: number, totalPages: number) {
  const onChange = jest.fn();
  render(<Pagination page={page} totalPages={totalPages} onChange={onChange} label="Test pages" />);
  return onChange;
}

// the page numbers that are shown as buttons, read from their names such as "Page 3".
const shownPages = () => screen.queryAllByRole("button", { name: /^Page \d+$/ }).map((button) => Number(button.textContent));

// the names of the "…" buttons.
const gaps = () => screen.queryAllByRole("button", { name: /^Show pages/ }).map((button) => button.getAttribute("aria-label"));

describe("Pagination", () => {
  it("draws nothing when there is only one page", () => {
    draw(1, 1);
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  it("shows every number up to 7 pages", () => {
    draw(1, 7);
    expect(shownPages()).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(gaps()).toEqual([]);
  });

  it.each([
    [1, [1, 2, 3, 4, 5, 20], ["Show pages 6 to 19"]],
    [10, [1, 9, 10, 11, 20], ["Show pages 2 to 8", "Show pages 12 to 19"]],
    [20, [1, 16, 17, 18, 19, 20], ["Show pages 2 to 15"]],
  ])("shortens a long row on page %i", (page, numbers, hidden) => {
    draw(page, 20);
    expect(shownPages()).toEqual(numbers);
    expect(gaps()).toEqual(hidden);
  });

  it("marks the page on screen", () => {
    draw(3, 7);
    expect(screen.getByRole("button", { name: "Page 3" })).toHaveAttribute("aria-current", "page");
  });

  it("moves one page back and forward", async () => {
    const onChange = draw(3, 7);
    await userEvent.click(screen.getByRole("button", { name: "Previous" }));
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onChange.mock.calls).toEqual([[2], [4]]);
  });

  it("turns off the button that would leave the list", () => {
    draw(1, 7);
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  });

  it("opens the hidden pages and chooses one", async () => {
    const onChange = draw(1, 20);
    await userEvent.click(screen.getByRole("button", { name: "Show pages 6 to 19" }));
    await userEvent.click(screen.getByRole("button", { name: "Page 12" }));

    expect(onChange).toHaveBeenCalledWith(12);
    // the box closes after the choice.
    expect(screen.queryByText("Jump to page")).not.toBeInTheDocument();
  });

  it("closes the box with the escape key or a click outside", async () => {
    draw(1, 20);
    const dots = screen.getByRole("button", { name: "Show pages 6 to 19" });

    await userEvent.click(dots);
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByText("Jump to page")).not.toBeInTheDocument();

    await userEvent.click(dots);
    await userEvent.click(document.body);
    expect(screen.queryByText("Jump to page")).not.toBeInTheDocument();
  });
});
