/* Certificate definitions. Wording and layout are TestSheet's own; they are not copied from any
   BSI model form or another vendor's certificate. */
(function () {
  'use strict';
  var RESULT3 = ['Yes', 'No', 'N/A'];
  var company = {
    id: 'company', title: 'Servicing organisation', remember: true, fields: [
      { id: 'name', label: 'Company name' },
      { id: 'phone', label: 'Phone', type: 'tel' },
      { id: 'address', label: 'Address', type: 'textarea', full: true },
      { id: 'email', label: 'Email', type: 'email' },
      { id: 'scheme', label: 'Third-party certification and number (if any)', placeholder: 'e.g. BAFE SP203-1, LPS 1014, or none' }
    ]
  };
  var premises = {
    id: 'premises', title: 'Client and premises', fields: [
      { id: 'client', label: 'Client name' },
      { id: 'contact', label: 'Responsible person / site contact' },
      { id: 'clientAddress', label: 'Client address', type: 'textarea' },
      { id: 'premisesAddress', label: 'Premises address (if different)', type: 'textarea' },
      { id: 'premisesName', label: 'Premises / building name' },
      { id: 'contactPhone', label: 'Contact phone', type: 'tel' }
    ]
  };
  var defects = {
    id: 'defects', title: 'Defects, faults and recommendations', type: 'table', addLabel: 'Add defect',
    empty: 'No defects recorded.',
    columns: [
      { id: 'desc', label: 'Defect or recommendation', w: 0.42 },
      { id: 'loc', label: 'Location / device', w: 0.2 },
      { id: 'pri', label: 'Priority', w: 0.14, type: 'select', options: ['', 'Urgent', 'Required', 'Advisory'] },
      { id: 'action', label: 'Action taken / proposed', w: 0.24 }
    ]
  };

  var FA = {
    id: 'fa', prefix: 'FA', file: 'fire-alarm-service-certificate',
    title: 'Fire Detection and Fire Alarm System',
    subtitle: 'Inspection and Servicing Certificate',
    std: 'BS 5839-1',
    sections: [
      { id: 'cert', title: 'Certificate', fields: [
        { id: 'certNo', label: 'Certificate number', auto: 'certno' },
        { id: 'visitDate', label: 'Date of visit', type: 'date', auto: 'today' },
        { id: 'visitType', label: 'Type of visit', type: 'select', options: ['Routine service (6-monthly)', 'Annual service (12-monthly)', 'Inspection only', 'Other'] },
        { id: 'standard', label: 'Recommendations worked to', value: 'BS 5839-1:2025' },
        { id: 'prevDate', label: 'Date of previous service', type: 'date' },
        { id: 'nextDate', label: 'Next service due', type: 'date', auto: 'next', months: 6 }
      ] },
      company, premises,
      { id: 'system', title: 'System details', fields: [
        { id: 'category', label: 'System category', type: 'select', options: ['', 'L1', 'L2', 'L3', 'L4', 'L5', 'M', 'P1', 'P2', 'L1/P1', 'L2/P2', 'L3/M', 'L4/M', 'L5/M', 'Other / mixed'] },
        { id: 'systype', label: 'System type', type: 'select', options: ['', 'Addressable', 'Conventional', 'Wireless (radio)', 'Hybrid (wired + radio)', 'Other'] },
        { id: 'panel', label: 'Control panel (CIE) make and model' },
        { id: 'panelLoc', label: 'Control panel location' },
        { id: 'zones', label: 'Number of zones', type: 'number' },
        { id: 'arc', label: 'Signals to alarm receiving centre (ARC)?', type: 'select', options: ['', 'Yes', 'No'] },
        { id: 'arcName', label: 'ARC name / account (if any)' },
        { id: 'extent', label: 'Extent of system covered by this certificate', type: 'textarea', full: true, placeholder: 'e.g. Whole system, all floors' }
      ] },
      { id: 'checks', title: 'Inspection and servicing checks', type: 'checks', options: RESULT3, items: [
        { id: 'logbook', text: 'Logbook reviewed: faults, events and false alarms since the last visit noted' },
        { id: 'faInvestigated', text: 'False alarms since the last visit investigated and actions recorded' },
        { id: 'changes', text: 'Building, layout or use checked for changes that affect the system (record any below)' },
        { id: 'cie', text: 'Control panel indications, controls, fault and disablement functions working' },
        { id: 'clock', text: 'Control panel date and time checked and corrected where needed' },
        { id: 'power', text: 'Mains supply secure and isolator labelled' },
        { id: 'batteries', text: 'Standby batteries and charger checked (condition, connections, voltages, load test)' },
        { id: 'detectors', text: 'Automatic detectors tested this visit (see device schedule)' },
        { id: 'mcps', text: 'Manual call points tested this visit (see device schedule)' },
        { id: 'sounders', text: 'Sounders and visual alarm devices operate correctly' },
        { id: 'arcSignals', text: 'Fire and fault signals to the ARC confirmed as received' },
        { id: 'interfaces', text: 'Interfaces and cause and effect operate as designed (door releases, plant, lifts, vents)' },
        { id: 'zonePlan', text: 'Zone plan displayed, correct and up to date' },
        { id: 'zoneVerify', text: 'Zone identification at the panel matches the zone tested (annual visit)' },
        { id: 'ducts', text: 'Duct smoke detectors functionally tested (annual visit)' },
        { id: 'radio', text: 'Radio devices: signal strength and battery levels checked' },
        { id: 'redundant', text: 'Redundant equipment removed or clearly labelled as not in use' },
        { id: 'restored', text: 'All disablements removed; system left fully working and site contact informed' }
      ] },
      { id: 'devices', title: 'Device schedule', type: 'table', addLabel: 'Add device type', fixedFirst: true,
        columns: [
          { id: 'type', label: 'Device type', w: 0.34 },
          { id: 'installed', label: 'Number installed', w: 0.16, type: 'number' },
          { id: 'tested', label: 'Tested this visit', w: 0.16, type: 'number' },
          { id: 'failed', label: 'Failed', w: 0.12, type: 'number' },
          { id: 'notes', label: 'Notes', w: 0.22 }
        ],
        rows: [{ type: 'Smoke detectors' }, { type: 'Heat detectors' }, { type: 'Multi-sensor detectors' }, { type: 'Manual call points' }, { type: 'Sounders' }, { type: 'Visual alarm devices (VADs)' }]
      },
      { id: 'power2', title: 'Standby power and false alarm rate', fields: [
        { id: 'battAh', label: 'Battery size and quantity', placeholder: 'e.g. 2 x 12V 7Ah' },
        { id: 'battDate', label: 'Battery date (fitted or marked)' },
        { id: 'battV', label: 'Battery voltage measured (V)' },
        { id: 'chargeV', label: 'Charger voltage measured (V)' },
        { id: 'faCount', label: 'False alarms in the last 12 months', type: 'number' },
        { id: 'detCount', label: 'Number of automatic detectors', type: 'number' },
        { id: 'faRate', label: 'False alarm rate per 100 detectors per year', type: 'computed', compute: 'farate', full: true }
      ] },
      defects,
      { id: 'notes', title: 'Variations and comments', fields: [
        { id: 'variations', label: 'Variations noted (all variations should also be recorded in the logbook)', type: 'textarea', full: true },
        { id: 'comments', label: 'Other comments', type: 'textarea', full: true }
      ] },
      { id: 'outcome', title: 'Result', fields: [
        { id: 'result', label: 'Overall condition of the system', type: 'select', full: true, result: true, options: ['', 'Satisfactory', 'Satisfactory with recommendations', 'Unsatisfactory: action required'] }
      ] },
      { id: 'sign', title: 'Declaration', type: 'signatures',
        declaration: 'I confirm that the fire detection and fire alarm system described above was inspected and serviced on the date shown, and that this certificate is a true record of the work carried out and of the defects found. Inspection and servicing visits are normally needed about every 6 months.',
        signers: [{ id: 'eng', label: 'Engineer' }, { id: 'client', label: 'Client / responsible person' }]
      }
    ]
  };

  var EL = {
    id: 'el', prefix: 'EL', file: 'emergency-lighting-certificate',
    title: 'Emergency Lighting',
    subtitle: 'Periodic Inspection and Test Certificate',
    std: 'BS 5266-1',
    sections: [
      { id: 'cert', title: 'Certificate', fields: [
        { id: 'certNo', label: 'Certificate number', auto: 'certno' },
        { id: 'visitDate', label: 'Date of test', type: 'date', auto: 'today' },
        { id: 'testType', label: 'Type of test', type: 'select', options: ['Annual full rated duration test', 'Monthly functional test', 'Periodic inspection', 'Other'] },
        { id: 'standard', label: 'Recommendations worked to', value: 'BS 5266-1' },
        { id: 'prevDate', label: 'Date of previous test', type: 'date' },
        { id: 'nextDate', label: 'Next test due', type: 'date', auto: 'next', months: 12 }
      ] },
      company, premises,
      { id: 'system', title: 'System details', fields: [
        { id: 'systype', label: 'System type', type: 'select', options: ['', 'Self-contained luminaires', 'Central battery', 'Generator backed', 'Combined / mixed', 'Other'] },
        { id: 'mode', label: 'Mode of operation', type: 'select', options: ['', 'Non-maintained', 'Maintained', 'Mixed maintained and non-maintained', 'Combined'] },
        { id: 'duration', label: 'Rated duration', type: 'select', options: ['', '3 hours', '1 hour', 'Other'] },
        { id: 'testSwitches', label: 'Test switch location(s)' },
        { id: 'luminaires', label: 'Number of luminaires', type: 'number' },
        { id: 'signs', label: 'Number of exit / safety signs', type: 'number' },
        { id: 'extent', label: 'Extent of installation covered by this certificate', type: 'textarea', full: true, placeholder: 'e.g. Whole building, ground to 3rd floor' },
        { id: 'eicr', label: 'Related electrical report / certificate number (if known)' },
        { id: 'instrument', label: 'Test instrument used (model and serial), or none' }
      ] },
      { id: 'checks', title: 'Inspection and test checks', type: 'checks', options: RESULT3, items: [
        { id: 'logbook', text: 'Logbook available and previous test entries up to date' },
        { id: 'drawings', text: 'Record drawings available and match the installation' },
        { id: 'changes', text: 'No changes to layout, decor or use that reduce the effectiveness of the system' },
        { id: 'coverage', text: 'Luminaires cover escape routes, exits, changes of direction and level, and fire equipment' },
        { id: 'signsOk', text: 'Exit and safety signs in the right places, correct format and clearly visible' },
        { id: 'condition', text: 'Luminaires and signs clean, undamaged and fitted with the correct lamps or LEDs' },
        { id: 'charging', text: 'Charge indicators lit on all units before the test' },
        { id: 'switches', text: 'Test facilities (key switches) present, working and labelled' },
        { id: 'functional', text: 'Simulated mains failure: every luminaire and sign lit' },
        { id: 'fullDuration', text: 'Full rated duration test: every luminaire and sign stayed lit for the rated duration' },
        { id: 'recharge', text: 'After the test, mains restored and all units charging again' },
        { id: 'central', text: 'Central battery: charger, batteries and changeover working' },
        { id: 'generator', text: 'Generator: starts, transfers load and runs correctly' },
        { id: 'selfLum', text: 'Self-luminous signs within their marked life' },
        { id: 'markings', text: 'Units marked so the correct replacement lamp and battery can be identified' }
      ] },
      { id: 'lums', title: 'Schedule of luminaires and signs tested', type: 'table', addLabel: 'Add luminaire', bulk: true,
        empty: 'No individual luminaire schedule recorded.',
        columns: [
          { id: 'ref', label: 'Ref', w: 0.09 },
          { id: 'loc', label: 'Location', w: 0.3 },
          { id: 'type', label: 'Type', w: 0.17, type: 'select', options: ['', 'Non-maintained', 'Maintained', 'Exit sign', 'Bulkhead', 'Twin spot', 'Other'] },
          { id: 'res', label: 'Result', w: 0.12, type: 'select', options: ['', 'Pass', 'Fail'] },
          { id: 'notes', label: 'Comments', w: 0.32 }
        ],
        rows: []
      },
      defects,
      { id: 'notes', title: 'Departures and comments', fields: [
        { id: 'variations', label: 'Departures from the recommendations (enter "None" if none)', type: 'textarea', full: true },
        { id: 'comments', label: 'Other comments', type: 'textarea', full: true }
      ] },
      { id: 'outcome', title: 'Result', fields: [
        { id: 'result', label: 'Overall condition of the installation', type: 'select', full: true, result: true, options: ['', 'Satisfactory', 'Satisfactory with recommendations', 'Unsatisfactory: action required'] }
      ] },
      { id: 'sign', title: 'Declaration', type: 'signatures',
        declaration: 'I confirm that the emergency lighting installation described above was inspected and tested on the date shown, and that this certificate is a true record of the results and of the defects found.',
        signers: [{ id: 'eng', label: 'Engineer' }, { id: 'client', label: 'Client / responsible person' }]
      }
    ]
  };
  window.TS_SCHEMAS = { fa: FA, el: EL };
})();
