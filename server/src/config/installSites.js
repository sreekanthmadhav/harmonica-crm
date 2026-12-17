/**
 * Customer sites whose meter installation dates are collected through a public link
 * (/schedule/:site?k=...). Each substation lists its Harmonica meter points as drawn on
 * the customer's single line diagram. Add a site here to get a new link.
 */
const feeder = (id, name, extra = {}) => ({ id, name, ...extra });

export const INSTALL_SITES = {
  ahalya: {
    name: 'Ahalya',
    title: 'Harmonica meter installation schedule',
    substations: [
      {
        key: 'asset',
        name: 'Asset Substation',
        spec: '22 kV incoming, 630 kVA transformer, 250 kVA DG',
        groups: [
          { label: 'Incomers', nodes: [feeder('M1', 'Transformer output', { sub: '630 kVA, LT side' }), feeder('M2', 'DG output', { sub: '250 kVA DG' })] },
          {
            label: '415 V LT busbar feeders',
            nodes: [
              feeder('M3', 'Engineering College'), feeder('M4', 'Pharmacy College 1'), feeder('M5', 'Pharmacy College 2'),
              feeder('M6', 'Nursing'), feeder('M7', 'IT Block'), feeder('M8', 'MBA Block'), feeder('M9', 'Punarjani Block'),
              feeder('M10', 'Workshop 1'), feeder('M11', 'Workshop 2'), feeder('M12', 'Kashyap Hostel'), feeder('M13', 'Veda Hostel'),
              feeder('M14', 'Adithi Hostel'), feeder('M15', 'Gayatri Hostel'), feeder('M16', 'Parenti Block'),
              feeder('M17', 'Quarters Block 1'), feeder('M18', 'Quarters Block 2'), feeder('M19', 'Quarters Block 3'),
            ],
          },
        ],
      },
      {
        key: 'khcl',
        name: 'KHCL Substation',
        spec: '22 kV incoming, 2 x 750 kVA transformers, 1050 kVA and 500 kVA DGs',
        groups: [
          {
            label: 'Incomers',
            nodes: [
              feeder('M6', 'Transformer 1 output', { sub: 'T1, 750 kVA, LT side' }), feeder('M1', 'Transformer 2 output', { sub: 'T2, 750 kVA, LT side' }),
              feeder('M11', 'DG-1 output', { sub: '1050 kVA DG' }), feeder('M12', 'DG-2 output', { sub: '500 kVA DG' }),
            ],
          },
          { label: '415 V LT busbar (T1) feeders', nodes: [feeder('M7', 'Eye Hospital 1'), feeder('M8', 'Eye Hospital 2'), feeder('M9', 'Eye Hospital 3'), feeder('M10', 'STP')] },
          { label: '415 V LT busbar (T2) feeders', nodes: [feeder('M2', 'ADH 1'), feeder('M3', 'ADH 2'), feeder('M4', 'ADH 3'), feeder('M5', 'Lake House')] },
        ],
      },
      {
        key: 'awach',
        name: 'AWACH Substation',
        spec: '22 kV incoming, 1000 kVA transformer, 380 kVA and 600 kVA DGs',
        groups: [
          { label: 'Incomers', nodes: [feeder('M1', 'Transformer output', { sub: '1000 kVA, LT side' }), feeder('M2', 'DG-1 output', { sub: '380 kVA DG' }), feeder('M3', 'DG-2 output', { sub: '600 kVA DG' })] },
          {
            label: '415 V LT busbar feeders',
            nodes: [
              feeder('M4', 'Chiller 1'), feeder('M5', 'Chiller 2'), feeder('M6', 'Chiller 3'), feeder('M7', 'Chiller Pump'),
              feeder('M8', "Women's Hostel 1"), feeder('M9', "Women's Hostel 2"), feeder('M10', 'STP'), feeder('M11', 'Sub Panel 1'),
              feeder('M12', 'AWACH UPS'), feeder('M13', 'AHU AWACH'), feeder('M14', 'Power House + Street Lights'),
            ],
          },
        ],
      },
      {
        key: 'ugpg',
        name: 'UG/PG Substation',
        spec: '22 kV incoming, 1250 kVA transformer, DG panel, near the solar generation site',
        groups: [
          { label: 'Incomers', nodes: [feeder('M1', 'Transformer output', { sub: '1250 kVA, LT side' }), feeder('M5', 'DG output', { sub: 'DG panel' })] },
          {
            label: '415 V LT busbar feeders',
            nodes: [
              feeder('M2', 'UG / PG', { newCt: true }), feeder('M3', 'Ayurveda Hospital', { newCt: true }), feeder('M4', 'Geriatric Hospital'),
            ],
          },
        ],
      },
    ],
  },
};

/** Every meter point of a site as { substation, meter } pairs. */
export function siteNodes(site) {
  return site.substations.flatMap((s) => s.groups.flatMap((g) => g.nodes.map((n) => ({ substation: s.key, meter: n.id, ...n, substationName: s.name }))));
}
