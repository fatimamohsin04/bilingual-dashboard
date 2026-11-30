/* A small CSV reader that follows RFC 4180: quoted fields, doubled quotes,
   commas and line breaks inside quotes, CRLF or LF line ends, optional BOM. */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.BD = root.BD || {};
    root.BD.csv = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function parseCsv(text) {
    if (typeof text !== 'string') throw new TypeError('CSV text must be a string');
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    var rows = [];
    var row = [];
    var field = '';
    var inQuotes = false;
    var fieldWasQuoted = false;
    var i = 0;
    function endField() {
      row.push(field);
      field = '';
      fieldWasQuoted = false;
    }
    function endRow() {
      endField();
      rows.push(row);
      row = [];
    }
    while (i < text.length) {
      var ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i += 2;
            continue;
          }
          inQuotes = false;
          i += 1;
          continue;
        }
        field += ch;
        i += 1;
        continue;
      }
      if (ch === '"' && field === '' && !fieldWasQuoted) {
        inQuotes = true;
        fieldWasQuoted = true;
        i += 1;
      } else if (ch === ',') {
        endField();
        i += 1;
      } else if (ch === '\r' || ch === '\n') {
        endRow();
        i += ch === '\r' && text[i + 1] === '\n' ? 2 : 1;
      } else {
        field += ch;
        i += 1;
      }
    }
    if (inQuotes) throw new SyntaxError('CSV ends inside a quoted field');
    if (field !== '' || fieldWasQuoted || row.length > 0) endRow();
    return rows;
  }

  /* Rows as objects. The header must match the expected columns exactly. */
  function parseTable(text, expectedColumns) {
    var rows = parseCsv(text);
    if (rows.length === 0) throw new SyntaxError('CSV has no header row');
    var header = rows[0];
    if (header.length !== expectedColumns.length || header.some(function (name, i) { return name !== expectedColumns[i]; })) {
      throw new SyntaxError('CSV header is ' + JSON.stringify(header) + ', expected ' + JSON.stringify(expectedColumns));
    }
    return rows.slice(1).map(function (cells, index) {
      if (cells.length !== header.length) {
        throw new SyntaxError('CSV row ' + (index + 2) + ' has ' + cells.length + ' cells, expected ' + header.length);
      }
      var record = {};
      header.forEach(function (name, i) {
        record[name] = cells[i];
      });
      return record;
    });
  }

  return { parseCsv: parseCsv, parseTable: parseTable };
});
