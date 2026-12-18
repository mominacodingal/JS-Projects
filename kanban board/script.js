const board = document.querySelector(".kanban-board");
const addNewBtn = board?.querySelector(".add-new-task");
const modal = board?.querySelector(".modal");
const heading = modal?.querySelector(".heading");
const description = modal?.querySelector(".description");

const columns = {
  "to-do": board?.querySelector(".col1 .to-do"),
  "in-progress": board?.querySelector(".col2 .in-progress"),
  done: board?.querySelector(".col3 .done"),
};

if (modal && heading && description) {
  heading.contentEditable = "true";
  description.contentEditable = "true";
  heading.dataset.placeholder ||= "Enter task heading...";
  description.dataset.placeholder ||= "Enter task description...";

  const actions = document.createElement("div");
  actions.className = "modal-actions";

  const statusSelect = document.createElement("select");
  statusSelect.className = "task-status";
  statusSelect.setAttribute("aria-label", "Task status");
  statusSelect.innerHTML = `
    <option value="to-do">To Do</option>
    <option value="in-progress">Progress</option>
    <option value="done">Done</option>
  `;

  const addTaskBtn = document.createElement("button");
  addTaskBtn.type = "button";
  addTaskBtn.className = "add-task-submit";
  addTaskBtn.textContent = "Add";

  const progressBtn = document.createElement("button");
  progressBtn.type = "button";
  progressBtn.className = "status-progress-btn";
  progressBtn.textContent = "Progress";

  actions.append(statusSelect, addTaskBtn, progressBtn);
  modal.appendChild(actions);

  const resetModalPosition = () => {
    modal.style.left = "50%";
    modal.style.top = "50%";
    modal.style.transform = "translate(-50%, -50%) scale(1)";
  };

  const closeModal = () => {
    if (!heading.textContent.trim()) heading.innerHTML = "";
    if (!description.textContent.trim()) description.innerHTML = "";
    modal.classList.remove("is-open");
  };

  const syncCardButtons = (card, status) => {
    const actionsRow = card.querySelector(".task-card-actions");
    const deleteBtn = actionsRow?.querySelector(".delete-task-btn");

    if (status === "done") {
      if (!deleteBtn) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "delete-task-btn";
        btn.textContent = "Delete";
        btn.addEventListener("click", () => card.remove());
        actionsRow.appendChild(btn);
      }
    } else if (deleteBtn) {
      deleteBtn.remove();
    }
  };

  const moveCardToStatus = (card, status) => {
    card.dataset.status = status;
    syncCardButtons(card, status);
    columns[status]?.appendChild(card);
  };

  const highlightColumnAt = (x, y, clear = false) => {
    let matched = null;
    for (const [status, target] of Object.entries(columns)) {
      const col = target?.closest(".column");
      if (!col) continue;
      const r = col.getBoundingClientRect();
      const inside = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      col.classList.toggle("is-drop-target", inside && !clear);
      if (inside) matched = status;
      if (clear) col.classList.remove("is-drop-target");
    }
    return matched;
  };

  const makeDraggable = (el, ignoreSelector, onDrop) => {
    let active = false;
    let startX = 0;
    let startY = 0;
    let origX = 0;
    let origY = 0;
    let ghost = null;

    el.addEventListener("pointerdown", (e) => {
      if (e.target.closest(ignoreSelector)) return;
      if (el === modal && !modal.classList.contains("is-open")) return;

      const rect = el.getBoundingClientRect();
      active = true;
      startX = e.clientX;
      startY = e.clientY;
      origX = rect.left;
      origY = rect.top;

      el.classList.add("is-dragging");
      el.setPointerCapture(e.pointerId);

      if (el === modal) {
        el.style.left = `${origX}px`;
        el.style.top = `${origY}px`;
        el.style.transform = "scale(1)";
      } else {
        ghost = el.cloneNode(true);
        Object.assign(ghost.style, {
          position: "fixed",
          left: `${origX}px`,
          top: `${origY}px`,
          width: `${rect.width}px`,
          zIndex: "2000",
          pointerEvents: "none",
          margin: "0",
        });
        document.body.appendChild(ghost);
      }
    });

    el.addEventListener("pointermove", (e) => {
      if (!active) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (el === modal) {
        const maxX = Math.max(8, window.innerWidth - el.offsetWidth - 8);
        const maxY = Math.max(8, window.innerHeight - el.offsetHeight - 8);
        el.style.left = `${Math.min(Math.max(8, origX + dx), maxX)}px`;
        el.style.top = `${Math.min(Math.max(8, origY + dy), maxY)}px`;
      } else if (ghost) {
        ghost.style.left = `${origX + dx}px`;
        ghost.style.top = `${origY + dy}px`;
        highlightColumnAt(e.clientX, e.clientY);
      }
    });

    const finish = (e) => {
      if (!active) return;
      active = false;
      el.classList.remove("is-dragging");
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);

      if (ghost) {
        const targetStatus = highlightColumnAt(e.clientX, e.clientY, true);
        ghost.remove();
        ghost = null;
        if (targetStatus && onDrop) onDrop(targetStatus);
      }
    };

    el.addEventListener("pointerup", finish);
    el.addEventListener("pointercancel", finish);
  };

  const createTaskDiv = (statusOverride) => {
    const title = heading.textContent.trim();
    const desc = description.textContent.trim();
    if (!title && !desc) return heading.focus();

    const status = statusOverride || statusSelect.value;
    const card = document.createElement("div");
    card.className = "task-card";
    card.dataset.status = status;

    const cardTitle = document.createElement("h3");
    cardTitle.textContent = title || "Untitled Task";

    const cardDesc = document.createElement("p");
    cardDesc.textContent = desc;

    const cardActions = document.createElement("div");
    cardActions.className = "task-card-actions";

    const toProgressBtn = document.createElement("button");
    toProgressBtn.type = "button";
    toProgressBtn.className = "status-progress-btn";
    toProgressBtn.textContent = "Progress";
    toProgressBtn.addEventListener("click", () => moveCardToStatus(card, "in-progress"));

    const toDoneBtn = document.createElement("button");
    toDoneBtn.type = "button";
    toDoneBtn.className = "status-done-btn";
    toDoneBtn.textContent = "Done";
    toDoneBtn.addEventListener("click", () => moveCardToStatus(card, "done"));

    cardActions.append(toProgressBtn, toDoneBtn);
    card.append(cardTitle, cardDesc, cardActions);

    makeDraggable(card, "button", (dropStatus) => moveCardToStatus(card, dropStatus));
    moveCardToStatus(card, status);

    heading.innerHTML = "";
    description.innerHTML = "";
    statusSelect.value = "to-do";
    closeModal();
  };

  makeDraggable(modal, ".heading, .description, .modal-actions");

  addNewBtn?.addEventListener("click", () => {
    resetModalPosition();
    modal.classList.add("is-open");
    heading.focus();
  });

  addTaskBtn.addEventListener("click", () => createTaskDiv());
  progressBtn.addEventListener("click", () => createTaskDiv("in-progress"));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });
}
