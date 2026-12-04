export function renderPoll(container, { poll, results }) {
  const total = Object.values(results).reduce((sum, count) => sum + count, 0);

  const title = document.createElement("h3");
  title.textContent = `${poll.room} · ${poll.question} (${poll.open ? "en cours" : "clos"})`;

  const list = document.createElement("ul");
  for (const choice of poll.choices) {
    const count = results[choice] ?? 0;
    const percent = total === 0 ? 0 : Math.round((count / total) * 100);
    const item = document.createElement("li");
    item.textContent = `${choice} : ${count} vote(s) · ${percent} %`;
    list.append(item);
  }

  const footer = document.createElement("p");
  footer.textContent = poll.open ? `Total : ${total} vote(s)` : `Résultats finaux · total : ${total} vote(s)`;

  container.replaceChildren(title, list, footer);
}
