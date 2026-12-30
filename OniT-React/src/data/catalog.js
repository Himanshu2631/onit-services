// Service catalog — supports all 9 required OniT service categories via stable string IDs
// while preserving backward-compatible legacy numeric indices (0..5) for existing bookings and tests.

export const advance = 99
export const warrantyDays = 30

export const BRAND_STATS = {
  rating: '4.8',
  ratingScale: '5',
  customers: '10,000+',
  warrantyDays,
  sourceUrl: 'https://www.onit.services/',
  aboutUrl: 'https://www.onit.services/about-us',
}

export const BRAND_CONTACT = {
  address: 'Aspen Heights, Vaibhav Khand, Indirapuram, Ghaziabad 201014',
  email: 'contact@onit.services',
  phoneDisplay: '+91 88005 02322',
  phoneHref: '+918800502322',
}

// Legacy 6-index arrays preserved verbatim so existing v1 records, icons.webp sprite positions,
// and existing unit tests remain 100% compatible without mutation.
export const services = [
  'AC repair',
  'Plumbing',
  'Electrical',
  'Cleaning',
  'Appliances',
  'Carpentry',
]
export const tasks = [
  ['Cooling check', 'AC cleaning', 'AC installation'],
  ['Tap or pipe leak', 'Blocked drain', 'Bathroom fitting'],
  ['Fan or light repair', 'Switch or socket', 'Wiring inspection'],
  ['Bathroom cleaning', 'Sofa cleaning', 'Kitchen cleaning'],
  ['Washing machine check', 'Fridge inspection', 'Other appliance'],
  ['Door or hinge repair', 'Furniture repair', 'Shelf installation'],
]
export const prices = [
  [299, 599, 1399],
  [199, 249, 349],
  [199, 149, 249],
  [499, 599, 799],
  [299, 349, 299],
  [249, 399, 449],
]
export const serviceSummaries = [
  'Cooling checks, cleaning & installation',
  'Leaks, blocked drains & fittings',
  'Fans, lights, sockets & wiring',
  'Bathroom, sofa & kitchen deep clean',
  'Washer, fridge & appliance checks',
  'Doors, hinges, furniture & shelves',
]

// Stage 3 — Full 9-category catalog keyed by stable identifiers
export const serviceCatalog = [
  {
    id: 'electrician',
    name: 'Electrician',
    legacyIndex: 2,
    spriteIndex: 2,
    iconName: 'Zap',
    shortDescription: 'Fans, switches & wiring',
    summary: 'Fans, lights, switches, sockets and wiring checks',
    availablePincodes: ['201014', '201309', '201010'],
    formFields: [
      { id: 'issueType', label: 'Fixture or line', type: 'select', options: ['Fan', 'Light', 'Switch/Socket', 'MCB/Wiring'] },
      { id: 'room', label: 'Room / area', type: 'text', placeholder: 'e.g. Bedroom, Kitchen' },
    ],
    tasks: [
      {
        id: 'elec-fan',
        serviceId: 'elec-fan',
        serviceName: 'Fan or light repair',
        name: 'Fan or light repair',
        categoryId: 'electrician',
        serviceGroup: 'Repairs & Maintenance',
        price: 199,
        inspectionFee: 199,
        pricingType: 'diagnosis',
        feeType: 'visit',
        originalPrice: null,
        durationMinutes: 45,
        duration: '45 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Diagnosis and fault check for ceiling fans, wall fans, tube lights or LED fixtures.',
        inclusions: ['Visual fault inspection', 'Continuity & capacitor check', 'Repair cost estimate before work'],
        exclusions: ['Replacement fan, light or capacitor cost', 'Concealed wall wiring replacement'],
        image: '/task-images/fan-repair.webp',
      },
      {
        id: 'elec-socket',
        serviceId: 'elec-socket',
        serviceName: 'Switch or socket',
        name: 'Switch or socket',
        categoryId: 'electrician',
        serviceGroup: 'Repairs & Maintenance',
        price: 149,
        inspectionFee: 149,
        pricingType: 'diagnosis',
        feeType: 'visit',
        originalPrice: null,
        durationMinutes: 30,
        duration: '30 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Check loose, sparking or non-working switches, sockets and power points.',
        inclusions: ['Single switchboard inspection', 'Terminal tightening & safety check', 'Estimate before parts replacement'],
        exclusions: ['New switch/socket modules or faceplates', 'Full distribution board rewiring'],
        image: '/task-images/switch-socket.webp',
      },
      {
        id: 'elec-wiring',
        serviceId: 'elec-wiring',
        serviceName: 'Wiring inspection',
        name: 'Wiring inspection',
        categoryId: 'electrician',
        serviceGroup: 'Repairs & Maintenance',
        price: 249,
        inspectionFee: 249,
        pricingType: 'diagnosis',
        feeType: 'visit',
        originalPrice: null,
        durationMinutes: 60,
        duration: '60 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'MCB tripping diagnosis, earthing check and circuit fault tracing.',
        inclusions: ['MCB/RCCB trip inspection', 'Basic earthing & load check', 'Written scope before repair'],
        exclusions: ['Cable laying or wall chasing', 'Replacement MCBs or spare parts'],
        image: '/task-images/wiring-check.webp',
      },
    ],
  },
  {
    id: 'plumber',
    name: 'Plumber',
    legacyIndex: 1,
    spriteIndex: 1,
    iconName: 'Wrench',
    shortDescription: 'Leaks, taps & fittings',
    summary: 'Tap leaks, blocked drains and bathroom fittings',
    availablePincodes: ['201014', '201309', '201010'],
    formFields: [
      { id: 'location', label: 'Leak or fixture spot', type: 'select', options: ['Kitchen', 'Bathroom', 'Utility/Balcony', 'Main line'] },
      { id: 'urgency', label: 'Active water leak?', type: 'select', options: ['Slow drip', 'Active leak', 'Blocked drain'] },
    ],
    tasks: [
      {
        id: 'plumb-leak',
        serviceId: 'plumb-leak',
        serviceName: 'Tap or pipe leak',
        name: 'Tap or pipe leak',
        categoryId: 'plumber',
        serviceGroup: 'Repairs & Maintenance',
        price: 199,
        inspectionFee: 199,
        pricingType: 'diagnosis',
        feeType: 'visit',
        originalPrice: null,
        durationMinutes: 45,
        duration: '45 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Identify dripping taps, leaking joints and exposed pipe seepage.',
        inclusions: ['Leak source diagnosis', 'Joint/washer check', 'Repair quote shared before work'],
        exclusions: ['Concealed wall breaking or tile work', 'New taps, mixers or pipe sections'],
        image: '/task-images/pipe-leak.webp',
      },
      {
        id: 'plumb-drain',
        serviceId: 'plumb-drain',
        serviceName: 'Blocked drain',
        name: 'Blocked drain',
        categoryId: 'plumber',
        serviceGroup: 'Repairs & Maintenance',
        price: 249,
        inspectionFee: 249,
        pricingType: 'diagnosis',
        feeType: 'visit',
        originalPrice: null,
        durationMinutes: 60,
        duration: '60 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Clear diagnosis for slow or choked kitchen sinks, floor traps and bathroom drains.',
        inclusions: ['Drain blockage inspection', 'Trap check & basic flow test', 'Quote before heavy descaling'],
        exclusions: ['Main sewer line excavation', 'Chemical consumables if required'],
        image: '/task-images/drain-block.webp',
      },
      {
        id: 'plumb-fitting',
        serviceId: 'plumb-fitting',
        serviceName: 'Bathroom fitting',
        name: 'Bathroom fitting',
        categoryId: 'plumber',
        serviceGroup: 'Repairs & Maintenance',
        price: 349,
        inspectionFee: 349,
        pricingType: 'diagnosis',
        feeType: 'visit',
        originalPrice: null,
        durationMinutes: 60,
        duration: '60 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Assessment and fitting support for showers, faucets, health faucets and flush valves.',
        inclusions: ['Mounting point inspection', 'Water pressure & alignment check', 'Transparent approval before extras'],
        exclusions: ['Fittings, silicone sealant or valves', 'Tile cutting or masonry work'],
        image: '/task-images/bath-fitting.webp',
      },
    ],
  },
  {
    id: 'carpenter',
    name: 'Carpenter',
    legacyIndex: 5,
    spriteIndex: 5,
    iconName: 'Hammer',
    shortDescription: 'Doors, furniture & repairs',
    summary: 'Doors, hinges, wooden furniture and shelf mounting',
    availablePincodes: ['201014', '201309', '201010'],
    formFields: [
      { id: 'itemType', label: 'Item type', type: 'select', options: ['Door/Hinge', 'Cabinet/Wardrobe', 'Chair/Table', 'Shelf/Mount'] },
      { id: 'material', label: 'Surface or material', type: 'text', placeholder: 'e.g. Wood, laminate, concrete wall' },
    ],
    tasks: [
      {
        id: 'carp-door',
        serviceId: 'carp-door',
        serviceName: 'Door or hinge repair',
        name: 'Door or hinge repair',
        categoryId: 'carpenter',
        serviceGroup: 'Repairs & Maintenance',
        price: 249,
        inspectionFee: 249,
        pricingType: 'diagnosis',
        feeType: 'visit',
        originalPrice: null,
        durationMinutes: 60,
        duration: '60 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Inspect squeaking, misaligned or loose door hinges, latches and frames.',
        inclusions: ['Door alignment & hinge inspection', 'Latch and lock-plate check', 'Repair estimate before work'],
        exclusions: ['Replacement hinges, locks or handles', 'Full door replacement or polishing'],
        image: '/task-images/door-hinge.webp',
      },
      {
        id: 'carp-furniture',
        serviceId: 'carp-furniture',
        serviceName: 'Furniture repair',
        name: 'Furniture repair',
        categoryId: 'carpenter',
        serviceGroup: 'Repairs & Maintenance',
        price: 399,
        inspectionFee: 399,
        pricingType: 'diagnosis',
        feeType: 'visit',
        originalPrice: null,
        durationMinutes: 90,
        duration: '90 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Inspection for wobbly tables, wardrobe channels, drawer slides and bed frames.',
        inclusions: ['Joint & structural stability check', 'Hardware compatibility assessment', 'Estimate before additional repair'],
        exclusions: ['Wood panels, laminates or adhesive', 'Drawer channels and spare hardware'],
        image: '/task-images/furniture-repair.webp',
      },
      {
        id: 'carp-shelf',
        serviceId: 'carp-shelf',
        serviceName: 'Shelf installation',
        name: 'Shelf installation',
        categoryId: 'carpenter',
        serviceGroup: 'Repairs & Maintenance',
        price: 449,
        inspectionFee: null,
        pricingType: 'fixed',
        feeType: 'service',
        originalPrice: null,
        durationMinutes: 60,
        duration: '60 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Precision wall drilling, leveling and mounting of one standard wooden or metal shelf.',
        inclusions: ['Wall marking & level alignment', 'Drilling and mounting of 1 shelf', 'Post-mount stability test'],
        exclusions: ['Shelf unit and heavy-duty anchors', 'Core drilling in glass or marble'],
        image: '/task-images/shelf-install.webp',
      },
    ],
  },
  {
    id: 'ro-services',
    name: 'RO Services',
    legacyIndex: null,
    spriteIndex: null,
    iconName: 'Droplets',
    shortDescription: 'Filters & purification',
    summary: 'Water purifier servicing, filter change and installation',
    availablePincodes: ['201014', '201309', '201010'],
    formFields: [
      { id: 'brand', label: 'Purifier brand / model', type: 'text', placeholder: 'e.g. RO + UV model' },
      { id: 'symptom', label: 'Issue type', type: 'select', options: ['Routine service', 'Low flow', 'Taste/TDS issue', 'Leakage'] },
    ],
    tasks: [
      {
        id: 'ro-service',
        serviceId: 'ro-service',
        serviceName: 'RO routine service',
        name: 'RO routine service',
        categoryId: 'ro-services',
        serviceGroup: 'Appliance Services',
        price: 349,
        inspectionFee: null,
        pricingType: 'fixed',
        feeType: 'service',
        originalPrice: null,
        durationMinutes: 60,
        duration: '60 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Routine cleaning, flow check and TDS testing for domestic RO water purifiers.',
        inclusions: ['Input & output TDS testing', 'Tank & housing cleaning', 'Leakage and pressure check'],
        exclusions: ['Replacement filters, membrane or UV lamp', 'Booster pump replacement'],
        image: '/task-images/ro-service.webp',
      },
      {
        id: 'ro-filter',
        serviceId: 'ro-filter',
        serviceName: 'Filter or membrane check',
        name: 'Filter or membrane check',
        categoryId: 'ro-services',
        serviceGroup: 'Appliance Services',
        price: 299,
        inspectionFee: 299,
        pricingType: 'diagnosis',
        feeType: 'visit',
        originalPrice: null,
        durationMinutes: 45,
        duration: '45 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Diagnose low water flow, bad taste, high TDS or choked sediment/carbon filters.',
        inclusions: ['TDS level measurement', 'Sediment & membrane inspection', 'Replacement quote before fitting'],
        exclusions: ['Cost of new filters or membrane', 'Plumbing modifications'],
        image: '/task-images/ro-filter.webp',
      },
      {
        id: 'ro-install',
        serviceId: 'ro-install',
        serviceName: 'RO installation',
        name: 'RO installation',
        categoryId: 'ro-services',
        serviceGroup: 'Appliance Services',
        price: 499,
        inspectionFee: null,
        pricingType: 'fixed',
        feeType: 'service',
        originalPrice: null,
        durationMinutes: 90,
        duration: '90 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Wall mounting, inlet/drain connection and first-run TDS test for domestic RO units.',
        inclusions: ['Standard wall mounting', 'Inlet & drain pipe connection', 'Initial flush & TDS verification'],
        exclusions: ['Extra pipe length or diverter valve', 'Electrical socket installation'],
        image: '/task-images/ro-install.webp',
      },
    ],
  },
  {
    id: 'kitchen-appliances',
    name: 'Kitchen Appliances',
    legacyIndex: 4,
    spriteIndex: null,
    iconName: 'Microwave',
    shortDescription: 'Chimneys, ovens & more',
    summary: 'Chimney, microwave, mixer, fridge and washer checks',
    availablePincodes: ['201014', '201309', '201010'],
    formFields: [
      { id: 'appliance', label: 'Appliance', type: 'select', options: ['Washing machine', 'Refrigerator', 'Microwave', 'Chimney'] },
      { id: 'brand', label: 'Brand / model', type: 'text', placeholder: 'Optional' },
    ],
    tasks: [
      {
        id: 'appl-washer',
        serviceId: 'appl-washer',
        serviceName: 'Washing machine check',
        name: 'Washing machine check',
        categoryId: 'kitchen-appliances',
        serviceGroup: 'Appliance Services',
        price: 299,
        inspectionFee: 299,
        pricingType: 'diagnosis',
        feeType: 'visit',
        originalPrice: null,
        durationMinutes: 60,
        duration: '60 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Diagnosis for spin, drainage, vibration, error code or water inlet faults.',
        inclusions: ['Full cycle fault check', 'Drain & inlet hose inspection', 'Quote shared before repair'],
        exclusions: ['PCB, motor, drum or belt spares', 'External plumbing work'],
        image: '/task-images/washer-check.webp',
      },
      {
        id: 'appl-fridge',
        serviceId: 'appl-fridge',
        serviceName: 'Fridge inspection',
        name: 'Fridge inspection',
        categoryId: 'kitchen-appliances',
        serviceGroup: 'Appliance Services',
        price: 349,
        inspectionFee: 349,
        pricingType: 'diagnosis',
        feeType: 'visit',
        originalPrice: null,
        durationMinutes: 60,
        duration: '60 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Inspect cooling loss, frost buildup, compressor noise or door gasket issues.',
        inclusions: ['Thermostat & cooling check', 'Compressor & relay inspection', 'Transparent repair estimate'],
        exclusions: ['Gas refilling or compressor replacement', 'Door gasket & shelf spares'],
        image: '/task-images/fridge-check.webp',
      },
      {
        id: 'appl-kitchen',
        serviceId: 'appl-kitchen',
        serviceName: 'Microwave or chimney check',
        name: 'Microwave or chimney check',
        categoryId: 'kitchen-appliances',
        serviceGroup: 'Appliance Services',
        price: 299,
        inspectionFee: 299,
        pricingType: 'diagnosis',
        feeType: 'visit',
        originalPrice: null,
        durationMinutes: 60,
        duration: '60 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Fault diagnosis for heating issues, suction loss, keypad faults or unusual noise.',
        inclusions: ['Electrical safety & fault check', 'Motor/heating inspection', 'Repair quote before parts work'],
        exclusions: ['Magnetron, duct pipe or filter spares', 'Deep chemical chimney degreasing'],
        image: '/task-images/kitchen-appl.webp',
      },
    ],
  },
  {
    id: 'ac-services',
    name: 'AC Services',
    legacyIndex: 0,
    spriteIndex: 0,
    iconName: 'AirVent',
    shortDescription: 'Cooling, cleaning & installation',
    summary: 'AC repairs, deep cleaning, installation and relocation services',
    availablePincodes: ['201014', '201309', '201010'],
    formFields: [
      { id: 'acType', label: 'AC type', type: 'select', options: ['Split AC', 'Window AC', 'Cassette/Commercial'] },
      { id: 'units', label: 'Number of units', type: 'number', placeholder: '1' },
    ],
    serviceGroups: [
      {
        id: 'repairs',
        name: 'Repairs',
        description: 'Diagnosis and repair of cooling, leakage, noise and other AC-related issues.',
        imageTaskId: 'ac-cooling',
        taskIds: ['ac-repair', 'ac-gas-refill'],
      },
      {
        id: 'services-cleaning',
        name: 'Services & Cleaning',
        description: 'Regular maintenance, deep cleaning and servicing for better cooling performance.',
        imageTaskId: 'ac-cleaning',
        taskIds: ['ac-cleaning'],
      },
      {
        id: 'installation-uninstallation',
        name: 'Installation/Uninstallation',
        description: 'Professional AC installation, removal and relocation services.',
        imageTaskId: 'ac-install',
        taskIds: ['ac-install'],
      },
    ],
    tasks: [
      {
        id: 'ac-cooling',
        serviceId: 'ac-cooling',
        serviceName: 'Cooling check',
        name: 'Cooling check',
        categoryId: 'ac-services',
        serviceGroup: 'Repairs',
        price: 299,
        inspectionFee: 299,
        pricingType: 'diagnosis',
        feeType: 'visit',
        group: 'repairs',
        originalPrice: null,
        durationMinutes: 60,
        duration: '60 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Cooling performance check, airflow inspection and fault diagnosis.',
        inclusions: ['Indoor & outdoor airflow check', 'Gas pressure & leak inspection', 'Repair quote before extra work'],
        exclusions: ['Gas refilling or capacitor replacement', 'PCB or compressor repairs'],
        image: '/task-images/ac-not-cooling.jpg',
      },
      {
        id: 'ac-cleaning',
        serviceId: 'ac-cleaning',
        serviceName: 'AC cleaning',
        name: 'AC cleaning',
        categoryId: 'ac-services',
        serviceGroup: 'Services & Cleaning',
        price: 599,
        inspectionFee: null,
        pricingType: 'fixed',
        feeType: 'service',
        group: 'services-cleaning',
        originalPrice: null,
        durationMinutes: 60,
        duration: '60 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Filter cleaning, indoor & outdoor unit wash for better cooling.',
        inclusions: ['Filter & cooling coil jet wash', 'Outdoor condenser cleaning', 'Post-service cooling check'],
        exclusions: ['Gas refilling or spare parts', 'High-rise scaffolding if needed'],
        image: '/task-images/ac-clean.webp',
      },
      {
        id: 'ac-install',
        serviceId: 'ac-install',
        serviceName: 'AC installation',
        name: 'AC installation',
        categoryId: 'ac-services',
        serviceGroup: 'Installation/Uninstallation',
        price: 1399,
        inspectionFee: null,
        pricingType: 'fixed',
        feeType: 'service',
        group: 'installation-uninstallation',
        originalPrice: null,
        durationMinutes: 120,
        duration: '2 hrs',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Standard AC mounting, pipe connection and post-install testing.',
        inclusions: ['Indoor & outdoor unit mounting', 'Standard pipe & power connection', 'Cooling & drainage test run'],
        exclusions: ['Extra copper pipe, stand or wiring', 'Core cutting or wall plastering'],
        image: '/task-images/ac-install.webp',
      },
      {
        id: 'ac-repair',
        serviceId: 'ac-repair',
        serviceName: 'AC Repair',
        name: 'AC Repair',
        categoryId: 'ac-services',
        serviceGroup: 'Repairs',
        price: 299,
        inspectionFee: 299,
        pricingType: 'diagnosis',
        feeType: 'visit',
        group: 'repairs',
        originalPrice: null,
        durationMinutes: 60,
        duration: '60 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Complete diagnostic check-up to identify the issue before proceeding with repairs.',
        inclusions: ['Complete diagnostic check-up to identify the issue before proceeding with repairs.'],
        exclusions: ['Spare parts, gas refilling and major PCB/compressor repair', 'Repair cost confirmed separately after diagnosis'],
        image: '/task-images/ac-repair-unit.jpg',
        repairOptions: [
          {
            id: 'ac-not-cooling',
            serviceId: 'ac-not-cooling',
            serviceName: 'AC not cooling',
            name: 'AC not cooling',
            categoryId: 'ac-services',
            serviceGroup: 'Repairs',
            price: 299,
            inspectionFee: 299,
            pricingType: 'diagnosis',
            feeType: 'visit',
            durationMinutes: 60,
            duration: '60 mins',
            averageRating: null,
            reviewCount: 0,
            description: 'Airflow temperature check, filter and gas pressure diagnosis.',
            inclusions: ['Digital thermometer vent check', 'Gas pressure & leak inspection', 'Repair estimate before work'],
            exclusions: ['Refrigerant gas refill', 'Compressor or capacitor spares'],
            image: '/task-images/ac-not-cooling.jpg',
          },
          {
            id: 'ac-water-leakage',
            serviceId: 'ac-water-leakage',
            serviceName: 'Water leakage',
            name: 'Water leakage',
            categoryId: 'ac-services',
            serviceGroup: 'Repairs',
            price: 299,
            inspectionFee: 299,
            pricingType: 'diagnosis',
            feeType: 'visit',
            durationMinutes: 45,
            duration: '45 mins',
            averageRating: null,
            reviewCount: 0,
            description: 'Inspect drain pipe blocks, condensate tray tilt and pipe insulation.',
            inclusions: ['Drain line & tray inspection', 'Slope & blockage check', 'Estimate before parts work'],
            exclusions: ['Replacement drain pipe', 'Wall seepage repair'],
            image: '/task-images/ac-water-leakage.jpg',
          },
          {
            id: 'ac-unusual-noise',
            serviceId: 'ac-unusual-noise',
            serviceName: 'Unusual noise',
            name: 'Unusual noise',
            categoryId: 'ac-services',
            serviceGroup: 'Repairs',
            price: 299,
            inspectionFee: 299,
            pricingType: 'diagnosis',
            feeType: 'visit',
            durationMinutes: 45,
            duration: '45 mins',
            averageRating: null,
            reviewCount: 0,
            description: 'Check blower fan alignment, loose panels, fan motor and vibration.',
            inclusions: ['Blower wheel & blade inspection', 'Mounting & vibration check', 'Quote before motor repair'],
            exclusions: ['Blower motor or bearing replacement', 'Outdoor stand replacement'],
            image: '/task-images/ac-unusual-noise.jpg',
          },
          {
            id: 'ac-not-turning-on',
            serviceId: 'ac-not-turning-on',
            serviceName: 'AC not turning on',
            name: 'AC not turning on',
            categoryId: 'ac-services',
            serviceGroup: 'Repairs',
            price: 349,
            inspectionFee: 349,
            pricingType: 'diagnosis',
            feeType: 'visit',
            durationMinutes: 60,
            duration: '60 mins',
            averageRating: null,
            reviewCount: 0,
            description: 'Electrical PCB, power supply, capacitor and remote sensor diagnosis.',
            inclusions: ['Multimeter PCB & power check', 'Fuse, plug & capacitor test', 'Estimate before parts replacement'],
            exclusions: ['PCB replacement or rewiring', 'Stabilizer or socket replacement'],
            image: '/task-images/ac-not-turning-on.jpg',
          },
        ],
      },
      {
        id: 'ac-gas-refill',
        serviceId: 'ac-gas-refill',
        serviceName: 'Gas Refill & Check-up',
        name: 'Gas Refill & Check-up',
        categoryId: 'ac-services',
        serviceGroup: 'Repairs',
        price: 2499,
        inspectionFee: null,
        pricingType: 'fixed',
        feeType: 'service',
        group: 'repairs',
        originalPrice: null,
        durationMinutes: 90,
        duration: '90 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Complete pressure check, leak testing and refrigerant top-up/refill with cooling verification.',
        inclusions: ['Manifold pressure & leak check-up', 'Refrigerant gas refill & vacuuming', 'Post-refill cooling temperature test'],
        exclusions: ['Major copper coil welding or replacement', 'PCB or compressor replacement'],
        image: '/task-images/ac-gas-refill.jpg',
        requiresUnitConfig: true,
      },
    ],
  },
  {
    id: 'cctv',
    name: 'CCTV',
    legacyIndex: null,
    spriteIndex: null,
    iconName: 'Cctv',
    shortDescription: 'Installation & troubleshooting',
    summary: 'Camera installation, DVR checks and cable troubleshooting',
    availablePincodes: ['201014', '201309', '201010'],
    formFields: [
      { id: 'cameraCount', label: 'Number of cameras', type: 'number', placeholder: '2' },
      { id: 'setupType', label: 'Setup', type: 'select', options: ['Home', 'Office/Shop', 'DVR/NVR app setup'] },
    ],
    tasks: [
      {
        id: 'cctv-check',
        serviceId: 'cctv-check',
        serviceName: 'Camera fault check',
        name: 'Camera fault check',
        categoryId: 'cctv',
        serviceGroup: 'Security & Access',
        price: 349,
        inspectionFee: 349,
        pricingType: 'diagnosis',
        feeType: 'visit',
        originalPrice: null,
        durationMinutes: 60,
        duration: '60 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Diagnose offline cameras, blurry video, power supply or cable signal issues.',
        inclusions: ['Camera & BNC/power connector check', 'DVR/NVR channel test', 'Repair estimate before work'],
        exclusions: ['Replacement cameras, adapters or cables', 'Scaffolding for high outdoor poles'],
        image: '/task-images/cctv-check.webp',
      },
      {
        id: 'cctv-install',
        serviceId: 'cctv-install',
        serviceName: 'CCTV camera installation',
        name: 'CCTV camera installation',
        categoryId: 'cctv',
        serviceGroup: 'Security & Access',
        price: 599,
        inspectionFee: null,
        pricingType: 'fixed',
        feeType: 'service',
        originalPrice: null,
        durationMinutes: 90,
        duration: '90 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Mounting, alignment and live-view testing for one standard CCTV camera.',
        inclusions: ['Wall/ceiling mounting of 1 camera', 'Angle adjustment & cable termination', 'Live feed verification'],
        exclusions: ['Camera hardware, DVR or hard disk', 'Extra cable length beyond 10 m'],
        image: '/task-images/cctv-install.webp',
      },
      {
        id: 'cctv-dvr',
        serviceId: 'cctv-dvr',
        serviceName: 'DVR / app setup support',
        name: 'DVR / app setup support',
        categoryId: 'cctv',
        serviceGroup: 'Security & Access',
        price: 399,
        inspectionFee: null,
        pricingType: 'fixed',
        feeType: 'service',
        originalPrice: null,
        durationMinutes: 60,
        duration: '60 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Mobile app pairing, recording schedule setup and playback verification.',
        inclusions: ['Mobile viewing app configuration', 'Recording & retention check', 'Basic playback walkthrough'],
        exclusions: ['Router/internet hardware upgrades', 'Hard disk replacement'],
        image: '/task-images/cctv-dvr.webp',
      },
    ],
  },
  {
    id: 'digital-lock',
    name: 'Digital Lock',
    legacyIndex: null,
    spriteIndex: null,
    iconName: 'KeyRound',
    shortDescription: 'Installation & access issues',
    summary: 'Smart lock fitting, keypad reset and battery/latch service',
    availablePincodes: ['201014', '201309', '201010'],
    formFields: [
      { id: 'doorType', label: 'Door type', type: 'select', options: ['Wooden main door', 'Flush/Bedroom door', 'Aluminium/Glass'] },
      { id: 'lockModel', label: 'Lock brand / model', type: 'text', placeholder: 'Optional' },
    ],
    tasks: [
      {
        id: 'lock-check',
        serviceId: 'lock-check',
        serviceName: 'Smart lock inspection',
        name: 'Smart lock inspection',
        categoryId: 'digital-lock',
        serviceGroup: 'Security & Access',
        price: 349,
        inspectionFee: 349,
        pricingType: 'diagnosis',
        feeType: 'visit',
        originalPrice: null,
        durationMinutes: 45,
        duration: '45 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Check latch misalignment, battery drain, fingerprint sensor or keypad errors.',
        inclusions: ['Latch & strike-plate check', 'Battery & keypad diagnostics', 'Repair estimate before work'],
        exclusions: ['Lock replacement modules or batteries', 'Door carpentry repairs'],
        image: '/task-images/lock-check.webp',
      },
      {
        id: 'lock-install',
        serviceId: 'lock-install',
        serviceName: 'Digital lock installation',
        name: 'Digital lock installation',
        categoryId: 'digital-lock',
        serviceGroup: 'Security & Access',
        price: 799,
        inspectionFee: null,
        pricingType: 'fixed',
        feeType: 'service',
        originalPrice: null,
        durationMinutes: 90,
        duration: '90 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Complete door cutout alignment, fitting and PIN/fingerprint testing.',
        inclusions: ['Standard wooden door fitting', 'Latch alignment & calibration', 'PIN/RFID/fingerprint test'],
        exclusions: ['Digital lock unit & extra batteries', 'Glass or heavy steel door fabrication'],
        image: '/task-images/lock-install.webp',
      },
      {
        id: 'lock-reset',
        serviceId: 'lock-reset',
        serviceName: 'Keypad or sensor setup',
        name: 'Keypad or sensor setup',
        categoryId: 'digital-lock',
        serviceGroup: 'Security & Access',
        price: 299,
        inspectionFee: null,
        pricingType: 'fixed',
        feeType: 'service',
        originalPrice: null,
        durationMinutes: 45,
        duration: '45 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Guided reset, user PIN/fingerprint registration and auto-lock calibration.',
        inclusions: ['Keypad/sensor reset (owner present)', 'Up to 3 user access setups', 'Auto-lock test'],
        exclusions: ['Damaged sensor replacement', 'Forced lockout entry without ownership'],
        image: '/task-images/lock-reset.webp',
      },
    ],
  },
  {
    id: 'pick-and-drop',
    name: 'Pick & Drop',
    legacyIndex: null,
    spriteIndex: null,
    iconName: 'Truck',
    shortDescription: 'Appliance pickup & delivery',
    summary: 'Local appliance pickup, service-centre drop and return',
    availablePincodes: ['201014', '201309', '201010'],
    formFields: [
      { id: 'itemSize', label: 'Item size', type: 'select', options: ['Small appliance', 'Medium (Microwave/RO)', 'Large (Two-person)'] },
      { id: 'dropPin', label: 'Drop PIN code', type: 'text', placeholder: 'e.g. 201309' },
    ],
    tasks: [
      {
        id: 'pd-pickup',
        serviceId: 'pd-pickup',
        serviceName: 'Appliance pickup & drop',
        name: 'Appliance pickup & drop',
        categoryId: 'pick-and-drop',
        serviceGroup: 'Logistics',
        price: 299,
        inspectionFee: null,
        pricingType: 'fixed',
        feeType: 'service',
        originalPrice: null,
        durationMinutes: 90,
        duration: '90 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'One-way local pickup and safe drop-off to an authorised service centre.',
        inclusions: ['Doorstep pickup & handover receipt', 'Standard protective wrapping', 'Service-centre drop confirmation'],
        exclusions: ['Out-of-zone intercity transport', 'Service-centre repair charges'],
        image: '/task-images/pd-pickup.webp',
      },
      {
        id: 'pd-return',
        serviceId: 'pd-return',
        serviceName: 'Return delivery',
        name: 'Return delivery',
        categoryId: 'pick-and-drop',
        serviceGroup: 'Logistics',
        price: 249,
        inspectionFee: null,
        pricingType: 'fixed',
        feeType: 'service',
        originalPrice: null,
        durationMinutes: 60,
        duration: '60 mins',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Collect your repaired appliance from the service centre and deliver home.',
        inclusions: ['Service-centre collection', 'Safe local transit', 'Doorstep handover check'],
        exclusions: ['Pending repair invoice payments', 'Re-installation at home'],
        image: '/task-images/pd-return.webp',
      },
      {
        id: 'pd-fragile',
        serviceId: 'pd-fragile',
        serviceName: 'Two-person handling slot',
        name: 'Two-person handling slot',
        categoryId: 'pick-and-drop',
        serviceGroup: 'Logistics',
        price: 499,
        inspectionFee: null,
        pricingType: 'fixed',
        feeType: 'service',
        originalPrice: null,
        durationMinutes: 120,
        duration: '2 hrs',
        averageRating: null,
        reviewCount: 0,
        quantity: 1,
        unitPrice: null,
        promotionalLabel: '',
        description: 'Dedicated two-person pickup and careful transport for heavy or fragile appliances.',
        inclusions: ['2 trained handlers', 'Cushioned transit support', 'Door-to-door handover receipt'],
        exclusions: ['Staircase carry above 3rd floor without lift', 'Dismantling/re-installation'],
        image: '/task-images/pd-fragile.webp',
      },
    ],
  },
]

// Preserve legacy 'cleaning' identifier so historical bookings remain readable without loss.
export const legacyServiceArchive = {
  cleaning: {
    id: 'cleaning',
    name: 'Cleaning (Legacy)',
    legacyIndex: 3,
    spriteIndex: 3,
    iconName: 'Sparkles',
    summary: 'Preserved legacy deep-cleaning service category',
    tasks: [
      { id: 'clean-bath', name: 'Bathroom cleaning', price: 499, feeType: 'service' },
      { id: 'clean-sofa', name: 'Sofa cleaning', price: 599, feeType: 'service' },
      { id: 'clean-kitchen', name: 'Kitchen cleaning', price: 799, feeType: 'service' },
    ],
  },
}

export const legacyIndexToServiceId = [
  'ac-services',
  'plumber',
  'electrician',
  'cleaning',
  'kitchen-appliances',
  'carpenter',
]

export const serviceIdToLegacyIndex = {
  'ac-services': 0,
  plumber: 1,
  electrician: 2,
  cleaning: 3,
  'kitchen-appliances': 4,
  carpenter: 5,
}

export function getServiceById(serviceId) {
  return serviceCatalog.find((s) => s.id === serviceId) || legacyServiceArchive[serviceId] || null
}

const SUPPORTED_SERVICE_IDS = new Set(serviceCatalog.map((s) => s.id))

export function isSupportedServiceId(serviceId) {
  return SUPPORTED_SERVICE_IDS.has(serviceId)
}

export function filterSupportedServiceIds(ids = []) {
  return (Array.isArray(ids) ? ids : []).filter((id) => SUPPORTED_SERVICE_IDS.has(id))
}

export function getServiceIdFromLegacyIndex(index) {
  return legacyIndexToServiceId[index] || null
}

export const areas = ['Indirapuram', 'Noida Sector 62', 'Vaishali'],
  pins = ['201014', '201309', '201010']
export const samples = [
  'AC ki service 8 din pehle hui thi, ab phir cooling nahi hai',
  'Kitchen tap is leaking',
  'Pankha nahi chal raha',
]
export const chips = ['AC not cooling again', 'Leaking tap', 'Fan repair']
export const published = [
  [
    'AC repair',
    'Rajesh Kumar',
    'Rajesh says his AC was cooling again the day he called. He appreciated how the technician explained the repair and what it cost.',
  ],
  [
    'Plumbing',
    'Pooja Sharma',
    'Pooja says the plumber arrived on time, repaired a leaking kitchen pipe neatly and charged no unexpected extras.',
  ],
  [
    'Cleaning',
    'Amit Verma',
    'Amit booked a deep clean before a family event. He was pleased with the result and would use the service again.',
  ],
  [
    'Electrical',
    'Neha Iyer',
    'Neha says the electrician arrived within an hour, located the fault and fixed it quickly.',
  ],
]
export const slots = ['9 am – 11 am', '12 pm – 2 pm', '4 pm – 6 pm']
export const days = ['Today', 'Tomorrow', 'Day after tomorrow']
export const seed = {
  id: 204,
  i: 0,
  serviceId: 'ac-services',
  task: 0,
  area: 0,
  dayLabel: '8 days ago',
  tech: 'Arjun Mehta',
  providerId: 'prov-401',
  done: true,
  seed: true,
  type: 0,
}

export const labelOf = (r) => {
  if (r.taskLabel) return r.taskLabel
  if (Number.isInteger(r.i) && tasks[r.i] && Number.isInteger(r.task) && tasks[r.i][r.task]) {
    return tasks[r.i][r.task]
  }
  const svc = getServiceById(r.serviceId)
  return svc?.tasks[r.task]?.name || svc?.name || 'Home service'
}
export const reference = (r) => (r.seed ? 'AC-204' : r.ref || r.id)
export function visitDate(offset) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}
export const availableSlots = (day, hour = new Date().getHours()) =>
  [0, 1, 2].filter((index) => day !== 0 || hour < [9, 12, 16][index])
export const stage = (r) =>
  r.cancel
    ? 'Cancelled'
    : r.done
      ? 'Completed'
      : r.tech
        ? 'Assigned'
        : r.type
          ? 'Under review'
          : 'Requested'
export const stageTone = (r) =>
  r.cancel
    ? 'cancelled'
    : r.done
      ? 'completed'
      : r.tech
        ? 'assigned'
        : r.type
          ? 'review'
          : 'pending'
export function stepForCategory({ category, detectedCategory, repeat, hasPrior = false }) {
  if (!repeat) return 'task'
  if (detectedCategory === -1) return 'repeat'
  if (category === detectedCategory) return 'repeat'
  return hasPrior ? 'repeat' : 'task'
}
export function validateFeedback({ stars, comment }) {
  const trimmed = typeof comment === 'string' ? comment.trim() : ''
  if (!stars && !trimmed) return 'Choose a star rating and add a comment.'
  if (!stars) return 'Choose a star rating before saving.'
  if (!trimmed) return 'Add a short comment about your visit.'
  return ''
}
export function breakdown(i, task) {
  const total = prices[i][task]
  return { total, advance, due: total - advance }
}
const SEED_AGE_MS = 8 * 86400000
function completedAt(r, now) {
  if (typeof r.finishedAt === 'number' && Number.isFinite(r.finishedAt)) return r.finishedAt
  if (r.seed) return now - SEED_AGE_MS
  return 0
}
export function daysLeft(r, now = Date.now()) {
  if (r.seed) return warrantyDays - 8
  if (typeof r.finishedAt !== 'number' || !Number.isFinite(r.finishedAt)) return null
  return Math.max(0, warrantyDays - Math.floor((now - r.finishedAt) / 86400000))
}
export function priorVisit(records, category, area, now = Date.now()) {
  return [...records, seed]
    .filter((r) => {
      if (!r.done || r.cancel || r.i !== category || r.area !== area) return false
      const left = daysLeft(r, now)
      return left === null || left > 0
    })
    .sort((a, b) => completedAt(b, now) - completedAt(a, now))[0]
}
export function expiredPriorVisit(records, category, area, now = Date.now()) {
  return [...records, seed]
    .filter((r) => {
      if (!r.done || r.cancel || r.i !== category || r.area !== area) return false
      return daysLeft(r, now) === 0
    })
    .sort((a, b) => completedAt(b, now) - completedAt(a, now))[0]
}
export function jobDate(job) {
  if (!job.finishedAt) return job.dayLabel
  return new Date(job.finishedAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}
export function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
const isIntInRange = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
export function isValidRecord(r) {
  if (!isPlainObject(r)) return false
  if (typeof r.id !== 'number' || !Number.isFinite(r.id)) return false
  if (!isIntInRange(r.i, 0, services.length - 1)) return false
  if (!isIntInRange(r.task, 0, tasks[r.i].length - 1)) return false
  if (!isIntInRange(r.area, 0, areas.length - 1)) return false
  if (![0, 1, 2].includes(r.type)) return false
  if (typeof r.done !== 'boolean') return false
  if (r.day !== undefined && !isIntInRange(r.day, 0, days.length - 1)) return false
  if (r.time !== undefined && !isIntInRange(r.time, 0, slots.length - 1)) return false
  return true
}
function sanitizeRecord(r) {
  return {
    ...r,
    serviceId: typeof r.serviceId === 'string' ? r.serviceId : getServiceIdFromLegacyIndex(r.i),
    cancel: Boolean(r.cancel),
    tech: typeof r.tech === 'string' ? r.tech : '',
    q: typeof r.q === 'string' ? r.q.slice(0, 250) : '',
    dayLabel: typeof r.dayLabel === 'string' ? r.dayLabel : '',
    finishedAt:
      typeof r.finishedAt === 'number' && Number.isFinite(r.finishedAt) ? r.finishedAt : undefined,
    priorId: typeof r.priorId === 'number' && Number.isFinite(r.priorId) ? r.priorId : undefined,
    originalTech: typeof r.originalTech === 'string' ? r.originalTech : undefined,
  }
}
export function sanitizeState(raw) {
  const empty = { area: 0, records: [], reviews: {} }
  if (!isPlainObject(raw)) return { data: empty, recovered: true }
  let recovered = false
  const area = isIntInRange(raw.area, 0, areas.length - 1) ? raw.area : ((recovered = true), 0)
  let records = []
  if (Array.isArray(raw.records)) {
    records = raw.records.filter(isValidRecord).map(sanitizeRecord)
    if (records.length !== raw.records.length) recovered = true
  } else {
    recovered = true
  }
  const reviews = {}
  if (isPlainObject(raw.reviews)) {
    for (const [id, entry] of Object.entries(raw.reviews)) {
      if (
        isPlainObject(entry) &&
        isIntInRange(entry.stars, 1, 5) &&
        typeof entry.comment === 'string' &&
        entry.comment.trim().length > 0
      ) {
        reviews[id] = { stars: entry.stars, comment: entry.comment.trim().slice(0, 400) }
      } else {
        recovered = true
      }
    }
  } else {
    recovered = true
  }
  return { data: { area, records, reviews }, recovered }
}
