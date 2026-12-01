import { useEffect, useState } from "react";

const storageKey = "renalmate:workspace:v1";
export function localDate(value = new Date()) {
  return [
    value.getFullYear(),
    String(value.getMonth() + 1).padStart(2, "0"),
    String(value.getDate()).padStart(2, "0"),
  ].join("-");
}
export const emptyProfile = {
  name: "",
  method: "",
  sessionDate: "",
  sessionTime: "",
  center: "",
  allergies: "",
  targets: {
    protein: "",
    fluid: "",
    sodium: "",
    potassium: "",
    phosphorus: "",
  },
};
function initialWorkspace() {
  const today = new Date();
  const day = localDate(today);
  const next = new Date(today);
  next.setDate(next.getDate() + 1);
  return {
    active: "demo",
    personal: { profile: { ...emptyProfile }, records: [] },
    demo: {
      profile: {
        ...emptyProfile,
        name: "体验用户",
        method: "血液透析",
        center: "社区透析中心",
        sessionTime: "08:30",
        sessionDate: localDate(next),
        targets: {
          protein: 60,
          fluid: 1000,
          sodium: 2000,
          potassium: 2000,
          phosphorus: 900,
        },
      },
      records: [
        {
          id: "demo-lunch",
          date: day,
          time: "12:30",
          type: "meal",
          name: "午餐 · 鱼肉配米饭",
          protein: 24,
          sodium: 420,
          potassium: 580,
          phosphorus: 220,
          kcal: 430,
        },
        {
          id: "demo-drink",
          date: day,
          time: "10:00",
          type: "fluid",
          name: "饮用水",
          fluid: 350,
        },
        {
          id: "demo-breakfast",
          date: day,
          time: "08:10",
          type: "meal",
          name: "早餐 · 鸡蛋三明治配饮品",
          fluid: 200,
          protein: 12,
          sodium: 290,
          potassium: 240,
          phosphorus: 160,
          kcal: 320,
        },
      ],
    },
  };
}

function readWorkspace() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    if (
      ["demo", "personal"].includes(data?.active) &&
      [data.demo, data.personal].every(
        (item) => item?.profile?.targets && Array.isArray(item.records),
      )
    )
      return data;
  } catch {
    /* Opening the app should work even when device storage is unavailable. */
  }
  return null;
}
export function useWorkspace(onStorageFailure) {
  const [value, setValue] = useState(
    () => readWorkspace() || initialWorkspace(),
  );
  useEffect(() => {
    const refresh = (e) => {
      if (e.key === storageKey) setValue(readWorkspace() || initialWorkspace());
    };
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);
  function commit(update) {
    const next = update(readWorkspace() || value);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      onStorageFailure();
    }
    setValue(next);
  }
  function editActive(update) {
    const key = value.active;
    commit((latest) => ({ ...latest, [key]: update(latest[key]) }));
  }
  return {
    mode: value.active,
    ...value[value.active],
    switchMode: (active) => commit((old) => ({ ...old, active })),
    saveProfile: (profile) => editActive((old) => ({ ...old, profile })),
    addRecord: (record) =>
      editActive((old) => ({ ...old, records: [record, ...old.records] })),
    removeRecord: (id) =>
      editActive((old) => ({
        ...old,
        records: old.records.filter((item) => item.id !== id),
      })),
  };
}
