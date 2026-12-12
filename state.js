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
  phone: "",
  dryWeight: "",
  weekdays: [],
  scheduleChanges: {},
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
  function shifted(days) {
    return new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + days,
      12,
    );
  }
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
        sessionDate: localDate(shifted(-6)),
        weekdays: [-6, -4, -1].map((offset) => shifted(offset).getDay()),
        dryWeight: 60,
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
        {
          id: "demo-health",
          date: day,
          time: "07:20",
          type: "health",
          name: "体重与血压",
          weight: 60.9,
          systolic: 128,
          diastolic: 78,
        },
        {
          id: "demo-session",
          date: localDate(shifted(-1)),
          time: "12:30",
          type: "dialysis",
          name: "血液透析",
          method: "血液透析",
          duration: 240,
          preWeight: 61.7,
          postWeight: 60.2,
          feeling: "有点累",
          symptoms: ["乏力"],
          recoveryMinutes: 120,
        },
        {
          id: "demo-health-two",
          date: localDate(shifted(-2)),
          time: "07:30",
          type: "health",
          name: "体重与血压",
          weight: 61.1,
          systolic: 135,
          diastolic: 81,
        },
        {
          id: "demo-health-three",
          date: localDate(shifted(-3)),
          time: "07:00",
          type: "health",
          name: "体重与血压",
          weight: 60.7,
          systolic: 126,
          diastolic: 76,
        },
        {
          id: "demo-session-two",
          date: localDate(shifted(-4)),
          time: "12:35",
          type: "dialysis",
          name: "血液透析",
          method: "血液透析",
          duration: 240,
          preWeight: 61.4,
          postWeight: 60.1,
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
      if (e.key === storageKey || e.key === null)
        setValue(readWorkspace() || initialWorkspace());
    };
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);
  const [memoryOnly, setMemoryOnly] = useState(false);
  function commit(update) {
    const next = update(memoryOnly ? value : readWorkspace() || value);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setMemoryOnly(false);
    } catch {
      setMemoryOnly(true);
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
    memoryOnly,
    movable: value.demo.records.filter(
      (row) => row.id != null && !String(row.id).startsWith("demo-"),
    ),
    moveToPersonal: (ids) =>
      commit((old) => {
        const chosen = new Set(ids);
        const existing = new Set(old.personal.records.map((row) => row.id));
        const moving = old.demo.records.filter(
          (row) =>
            row.id != null &&
            !String(row.id).startsWith("demo-") &&
            chosen.has(row.id),
        );
        const moved = new Set(moving.map((row) => row.id));
        return {
          ...old,
          active: "personal",
          demo: {
            ...old.demo,
            records: old.demo.records.filter((row) => !moved.has(row.id)),
          },
          personal: {
            ...old.personal,
            records: [
              ...moving.filter((row) => !existing.has(row.id)),
              ...old.personal.records,
            ],
          },
        };
      }),
    ...value[value.active],
    switchMode: (active) => commit((old) => ({ ...old, active })),
    saveProfile: (profile) => editActive((old) => ({ ...old, profile })),
    addRecord: (record, destination = value.active) =>
      commit((old) => ({
        ...old,
        active: destination,
        [destination]: {
          ...old[destination],
          records: [record, ...old[destination].records],
        },
      })),
    removeRecord: (id) =>
      editActive((old) => ({
        ...old,
        records: old.records.filter((item) => item.id !== id),
      })),
  };
}
