import { fireEvent, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../../src/patterns/accordion/Accordion";
import type { AccordionProps } from "../../src/patterns/accordion/Accordion";
import { renderThemed } from "../utils";

function Demo(props: AccordionProps) {
  return (
    <Accordion testID="acc" {...props}>
      <AccordionItem value="a">
        <AccordionTrigger description="About A" meta="3" icon={<Text>i</Text>}>
          Alpha
        </AccordionTrigger>
        <AccordionContent testID="content-a">
          <Text>body A</Text>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="b">
        <AccordionTrigger>Beta</AccordionTrigger>
        <AccordionContent forceMount testID="content-b">
          <Text>body B</Text>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="c" disabled>
        <AccordionTrigger>Gamma</AccordionTrigger>
        <AccordionContent>
          <Text>body C</Text>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

const trigger = (name: string) => screen.getByRole("button", { name: new RegExp(name) });

describe("Accordion type=single", () => {
  it("renders closed items unmounted and shows description, meta and icon", async () => {
    await renderThemed(<Demo type="single" />);
    expect(screen.getByText("About A")).toBeTruthy();
    expect(screen.getByText("3")).toBeTruthy();
    expect(screen.getByText("i")).toBeTruthy();
    expect(screen.queryByText("body A")).toBeNull();
    expect(trigger("Alpha")).not.toBeExpanded();
  });

  it("opens one item at a time and reports the value", async () => {
    const onValueChange = jest.fn();
    const onPress = jest.fn();
    await renderThemed(
      <Accordion type="single" onValueChange={onValueChange}>
        <AccordionItem value="a">
          <AccordionTrigger onPress={onPress}>Alpha</AccordionTrigger>
          <AccordionContent>
            <Text>body A</Text>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger>Beta</AccordionTrigger>
          <AccordionContent>
            <Text>body B</Text>
          </AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    await fireEvent.press(trigger("Alpha"));
    expect(screen.getByText("body A")).toBeTruthy();
    expect(onValueChange).toHaveBeenLastCalledWith("a");
    expect(onPress).toHaveBeenCalledTimes(1);
    await fireEvent.press(trigger("Beta"));
    expect(screen.queryByText("body A")).toBeNull();
    expect(screen.getByText("body B")).toBeTruthy();
    expect(onValueChange).toHaveBeenLastCalledWith("b");
  });

  it("keeps the open item open unless collapsible", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<Demo type="single" defaultValue="a" onValueChange={onValueChange} />);
    await fireEvent.press(trigger("Alpha"));
    expect(screen.getByText("body A")).toBeTruthy();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("closes the open item when collapsible and reports an empty value", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<Demo type="single" collapsible defaultValue="a" onValueChange={onValueChange} />);
    await fireEvent.press(trigger("Alpha"));
    expect(screen.queryByText("body A")).toBeNull();
    expect(onValueChange).toHaveBeenCalledWith("");
  });

  it("is controlled by value, including the empty string", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<Demo type="single" value="" onValueChange={onValueChange} />);
    expect(screen.queryByText("body A")).toBeNull();
    await fireEvent.press(trigger("Alpha"));
    expect(onValueChange).toHaveBeenCalledWith("a");
    expect(screen.queryByText("body A")).toBeNull();
  });
});

describe("Accordion type=multiple", () => {
  it("opens several items and closes them again", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<Demo type="multiple" onValueChange={onValueChange} />);
    await fireEvent.press(trigger("Alpha"));
    await fireEvent.press(trigger("Beta"));
    expect(onValueChange).toHaveBeenLastCalledWith(["a", "b"]);
    expect(screen.getByText("body A")).toBeTruthy();
    await fireEvent.press(trigger("Alpha"));
    expect(onValueChange).toHaveBeenLastCalledWith(["b"]);
    expect(screen.queryByText("body A")).toBeNull();
  });

  it("starts from defaultValue and follows a controlled list", async () => {
    await renderThemed(<Demo type="multiple" defaultValue={["a"]} />);
    expect(screen.getByText("body A")).toBeTruthy();
    await renderThemed(<Demo type="multiple" value={["b"]} />);
    expect(screen.queryByText("body A")).toBeNull();
    expect(screen.getByText("body B")).toBeTruthy();
  });
});

describe("Accordion details", () => {
  it("forceMount keeps closed content mounted but hidden", async () => {
    await renderThemed(<Demo type="single" />);
    expect(screen.getByTestId("content-b", { includeHiddenElements: true })).toHaveStyle({ display: "none" });
    await fireEvent.press(trigger("Beta"));
    expect(screen.getByTestId("content-b")).toBeTruthy();
  });

  it("disables one item or the whole accordion", async () => {
    await renderThemed(<Demo type="single" />);
    expect(trigger("Gamma")).toBeDisabled();
    await fireEvent.press(trigger("Gamma"));
    expect(screen.queryByText("body C")).toBeNull();
    await renderThemed(<Demo type="single" disabled />);
    expect(trigger("Alpha")).toBeDisabled();
  });

  it("renders the card variant and accepts animated and style", async () => {
    await renderThemed(<Demo type="single" variant="card" animated={false} style={{ opacity: 0.9 }} />);
    expect(screen.getByTestId("acc")).toHaveStyle({ opacity: 0.9 });
    expect(screen.getAllByRole("button")).toHaveLength(3);
  });

  it("throws when parts are used outside their parents", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(renderThemed(<AccordionItem value="x" />)).rejects.toThrow("inside <Accordion>");
    await expect(
      renderThemed(
        <Accordion type="single">
          <AccordionTrigger>x</AccordionTrigger>
        </Accordion>,
      ),
    ).rejects.toThrow("inside <AccordionItem>");
    spy.mockRestore();
  });
});

describe("own disabled on AccordionTrigger", () => {
  it("keeps an individually disabled trigger disabled in an enabled item", async () => {
    await renderThemed(
      <Accordion type="single" collapsible>
        <AccordionItem value="a">
          <AccordionTrigger disabled>Solo</AccordionTrigger>
          <AccordionContent>
            <Text>solo body</Text>
          </AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    await fireEvent.press(screen.getByRole("button", { name: /Solo/ }));
    expect(screen.queryByText("solo body")).toBeNull();
  });
});
