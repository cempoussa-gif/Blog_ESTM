import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { demoTopics } from "@/data/demo-content";
import { TopicList } from "./topic-list";

describe("TopicList", () => {
  it("rend un lien accessible pour chaque sujet", () => {
    render(<TopicList topics={demoTopics} />);

    expect(screen.getAllByRole("article")).toHaveLength(4);
    expect(screen.getByRole("link", { name: /forum estm/i })).toBeInTheDocument();
  });

  it("rend un état vide explicite", () => {
    render(<TopicList topics={[]} />);

    expect(screen.getByText(/aucun sujet/i)).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  it("rend une panne API sans afficher de contenu de démonstration", () => {
    render(<TopicList topics={[]} apiUnavailable />);

    expect(screen.getByRole("alert")).toHaveTextContent(/aucune donnée de démonstration/i);
    expect(screen.queryByText(/sujets de démonstration/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  it("utilise l'identifiant API dans le lien vers un sujet distant", () => {
    const remoteTopic = {
      ...demoTopics[0],
      id: "42",
      slug: "42",
    };
    render(<TopicList topics={[remoteTopic]} />);

    expect(screen.getByRole("link", { name: remoteTopic.title })).toHaveAttribute("href", "/topics/42");
  });
});
