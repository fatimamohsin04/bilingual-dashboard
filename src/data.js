/* Reads and checks the tourism CSV, and adds the two derived columns.
   Every check fails loudly: a bad file must stop the build, not draw a chart. */
(function (root, factory) {
  'use strict';
  var deps = typeof module === 'object' && module.exports
    ? { csv: require('./csv.js'), stats: require('./stats.js') }
    : { csv: root.BD.csv, stats: root.BD.stats };
  var api = factory(deps);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.BD = root.BD || {};
    root.BD.dataTools = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (deps) {
  'use strict';

  var COLUMNS = [
    'quarter',
    'hotel_occupancy_pct',
    'apartment_occupancy_pct',
    'hotel_stay_nights',
    'apartment_stay_nights',
    'saudi_employees',
    'non_saudi_employees'
  ];
  var COUNT_COLUMNS = ['saudi_employees', 'non_saudi_employees'];
  var PERCENT_COLUMNS = ['hotel_occupancy_pct', 'apartment_occupancy_pct'];
  var NUMBER_PATTERN = /^\d+(\.\d+)?$/;
  var INTEGER_PATTERN = /^\d+$/;
  var QUARTER_PATTERN = /^(\d{4})-Q([1-4])$/;

  function quarterNumber(label) {
    var match = QUARTER_PATTERN.exec(label);
    return Number(match[1]) * 4 + (Number(match[2]) - 1);
  }

  function parseQuarter(label) {
    var match = QUARTER_PATTERN.exec(label);
    if (!match) throw new RangeError('Invalid quarter label: ' + JSON.stringify(label));
    return { year: Number(match[1]), quarter: Number(match[2]) };
  }

  function loadTourismRows(csvText) {
    var records = deps.csv.parseTable(csvText, COLUMNS);
    if (records.length === 0) throw new RangeError('The CSV has no observations');
    var seen = Object.create(null);
    var rows = records.map(function (record) {
      var label = record.quarter;
      if (!QUARTER_PATTERN.test(label)) throw new RangeError('Invalid quarter label: ' + JSON.stringify(label));
      if (seen[label]) throw new RangeError('Duplicate quarter: ' + label);
      seen[label] = true;
      var row = { quarter: label };
      COLUMNS.slice(1).forEach(function (name) {
        var text = record[name];
        var isCount = COUNT_COLUMNS.indexOf(name) >= 0;
        var pattern = isCount ? INTEGER_PATTERN : NUMBER_PATTERN;
        if (!pattern.test(text)) {
          throw new RangeError('Bad value for ' + name + ' in ' + label + ': ' + JSON.stringify(text));
        }
        row[name] = Number(text);
        if (PERCENT_COLUMNS.indexOf(name) >= 0 && row[name] > 100) {
          throw new RangeError('Percentage above 100 for ' + name + ' in ' + label);
        }
      });
      row.total_employees = row.saudi_employees + row.non_saudi_employees;
      if (row.total_employees <= 0) throw new RangeError('No employees in ' + label);
      row.saudi_share_pct = deps.stats.shareOf(row.saudi_employees, row.total_employees);
      row.non_saudi_share_pct = deps.stats.shareOf(row.non_saudi_employees, row.total_employees);
      return row;
    });
    rows.sort(function (a, b) {
      return quarterNumber(a.quarter) - quarterNumber(b.quarter);
    });
    for (var i = 1; i < rows.length; i += 1) {
      if (quarterNumber(rows[i].quarter) !== quarterNumber(rows[i - 1].quarter) + 1) {
        throw new RangeError('Quarters are not consecutive: ' + rows[i - 1].quarter + ' then ' + rows[i].quarter);
      }
    }
    return rows;
  }

  return { COLUMNS: COLUMNS, parseQuarter: parseQuarter, loadTourismRows: loadTourismRows };
});
