const layouts = {
  stadium: [
    { name: "North Stand", code: "N", rows: ["A", "B", "C", "D"], seatsPerRow: 12, basePrice: 1200 },
    { name: "East Stand", code: "E", rows: ["A", "B", "C", "D", "E"], seatsPerRow: 14, basePrice: 900 },
    { name: "South Stand", code: "S", rows: ["A", "B", "C", "D"], seatsPerRow: 12, basePrice: 1000 },
    { name: "VIP Box", code: "V", rows: ["A", "B"], seatsPerRow: 8, basePrice: 2500 }
  ],
  arena: [
    { name: "Courtside", code: "C", rows: ["A", "B"], seatsPerRow: 10, basePrice: 3200 },
    { name: "Lower Bowl", code: "L", rows: ["A", "B", "C", "D"], seatsPerRow: 12, basePrice: 1800 },
    { name: "Upper Bowl", code: "U", rows: ["A", "B", "C", "D", "E"], seatsPerRow: 14, basePrice: 850 }
  ],
  indoor: [
    { name: "Premium", code: "P", rows: ["A", "B", "C"], seatsPerRow: 10, basePrice: 2200 },
    { name: "Gold", code: "G", rows: ["A", "B", "C", "D"], seatsPerRow: 12, basePrice: 1400 },
    { name: "Silver", code: "S", rows: ["A", "B", "C", "D"], seatsPerRow: 12, basePrice: 750 }
  ]
};

export function createSeatMap(layout = "stadium", blockedSeatIds = []) {
  const sections = layouts[layout] || layouts.stadium;
  const blocked = new Set(blockedSeatIds);

  return sections.flatMap((section) =>
    section.rows.flatMap((row, rowIndex) =>
      Array.from({ length: section.seatsPerRow }, (_, index) => {
        const number = index + 1;
        return {
          seatId: `${section.code}-${row}-${number}`,
          section: section.name,
          row,
          number,
          price: section.basePrice + rowIndex * 75,
          status: blocked.has(`${section.code}-${row}-${number}`) ? "booked" : "available"
        };
      })
    )
  );
}
