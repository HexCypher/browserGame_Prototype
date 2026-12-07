/** Render explicit loadout snapshots in the HUD, ascension screen and pause menu. */
export function renderLoadout(container, groups, { compact = false } = {}) {
  container.classList.toggle('loadout-compact', compact);
  container.replaceChildren(...groups.map(group => {
    const section = document.createElement('section'); section.className = `loadout-group ${group.category}`;
    const heading = document.createElement('h3'); heading.textContent = `${group.name} · ${group.used} / ${group.limit}`;
    const list = document.createElement('ol'); list.className = 'loadout-slots';
    for (let index = 0; index < group.limit; index++) {
      const item = group.items[index], slot = document.createElement('li');
      slot.className = item ? 'loadout-slot' : 'loadout-slot empty';
      const label = item ? `${item.name} · Rank ${item.rank} / ${item.max}` : `Empty ${group.category} slot`;
      slot.title = label; slot.setAttribute('aria-label', label);
      const icon = document.createElement('span'); icon.className = 'loadout-icon'; icon.textContent = item?.icon ?? '·'; icon.setAttribute('aria-hidden','true');
      slot.append(icon);
      if (!compact) {
        const name = document.createElement('span'); name.className = 'loadout-name'; name.textContent = item?.name ?? 'Empty slot'; slot.append(name);
      }
      if (item) {
        const rank = document.createElement('small'); rank.textContent = compact ? item.rank : `Rank ${item.rank} / ${item.max}`; slot.append(rank);
      }
      list.append(slot);
    }
    section.append(heading, list); return section;
  }));
}
