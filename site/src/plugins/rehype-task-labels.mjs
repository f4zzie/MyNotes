import { visit } from "unist-util-visit";

// GitHub-style task lists render as disabled checkboxes with no label. Give each one an
// accessible name that says whether the item is done, so screen readers announce more than
// "checkbox".
export function rehypeTaskLabels() {
  return (tree) => {
    visit(tree, "element", (node) => {
      if (node.tagName !== "input" || node.properties?.type !== "checkbox") return;
      node.properties.ariaLabel = node.properties.checked ? "Done" : "Not done";
    });
  };
}
