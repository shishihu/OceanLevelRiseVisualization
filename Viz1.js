const gases = [
  { key: "CO2", label: "CO₂", color: "#d94841" },
  { key: "GWP_100_AR5_CH4", label: "Methane (CH₄, AR5 GWP100)", color: "#3676b8" },
  { key: "GWP_100_AR5_F-gases", label: "F-Gases", color: "#36b85d" },
  { key: "GWP_100_AR5_N2O", label: "Nitrous Oxide", color: "#e28131" }
];

const chart = d3.select("#my_dataviz");
const status = d3.select("#chart-status");

d3.text("CSVFiles/2024GlobalEmissionsBySector.csv")
  .then(function (csvText) {
    const rows = d3.csvParseRows(csvText);
    const valuesBySector = new Map();

    rows.forEach(function (row) {
      if (!row[0]) return;
      const gas = gases.find(function (item) {
        return item.key === row[0].replace(/^\uFEFF/, "");
      });
      if (!gas || !row[1]) return;

      const observations = row.slice(4)
        .filter(function (value) { return value.trim() !== ""; })
        .map(Number)
        .filter(Number.isFinite);
      if (observations.length === 0) return;

      if (!valuesBySector.has(row[1])) {
        valuesBySector.set(row[1], {});
      }
      valuesBySector.get(row[1])[gas.key] = observations[observations.length - 1];
    });

    const data = Array.from(valuesBySector, function ([sector, values]) {
      return { sector: sector, values: values };
    }).filter(function (item) {
      return gases.some(function (gas) {
        return Number.isFinite(item.values[gas.key]);
      });
    });

    if (data.length === 0) {
      status.text("No CO₂ or methane sector data was found in the emissions file.");
      return;
    }

    const margin = { top: 24, right: 96, bottom: 64, left: 190 };
    const containerWidth = chart.node().clientWidth;
    const width = Math.max(760, containerWidth);
    const plotWidth = width - margin.left - margin.right;
    const groupHeight = 62;
    const plotHeight = data.length * groupHeight;
    const height = margin.top + plotHeight + margin.bottom;
    const maxValue = d3.max(data, function (item) {
      return d3.max(gases, function (gas) { return item.values[gas.key]; });
    }) || 0;

    const x = d3.scaleLinear()
      .domain([0, maxValue * 1.12])
      .nice()
      .range([0, plotWidth]);
    const y = d3.scaleBand()
      .domain(data.map(function (item) { return item.sector; }))
      .range([0, plotHeight])
      .paddingInner(0.18);
    const yGas = d3.scaleBand()
      .domain(gases.map(function (gas) { return gas.key; }))
      .range([0, y.bandwidth()])
      .padding(0.12);

    const legend = chart.append("div").attr("class", "chart-legend");
    gases.forEach(function (gas) {
      const item = legend.append("span").attr("class", "legend-item");
      item.append("span")
        .attr("class", "legend-swatch")
        .style("background-color", gas.color);
      item.append("span").text(gas.label);
    });

    const svg = chart.append("svg")
      .attr("width", width)
      .attr("height", height)
      .attr("role", "img")
      .attr("aria-label", "Grouped horizontal bars compare carbon dioxide and methane emissions by sector.");
    const plot = svg.append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    plot.append("g")
      .attr("class", "chart-grid")
      .attr("transform", `translate(0,${plotHeight})`)
      .call(d3.axisBottom(x).ticks(6).tickSize(-plotHeight).tickFormat(function () { return ""; }));

    plot.append("g")
      .attr("class", "chart-x-axis")
      .attr("transform", `translate(0,${plotHeight})`)
      .call(d3.axisBottom(x).ticks(6).tickFormat(d3.format("~s")));

    plot.append("g")
      .attr("class", "chart-y-axis")
      .call(d3.axisLeft(y).tickSizeOuter(0));

    const bars = plot.selectAll(".sector-bars")
      .data(data)
      .join("g")
      .attr("class", "sector-bars")
      .attr("transform", function (item) { return `translate(0,${y(item.sector)})`; });

    bars.selectAll("rect")
      .data(function (item) {
        return gases
          .filter(function (gas) { return Number.isFinite(item.values[gas.key]); })
          .map(function (gas) {
            return { gas: gas, value: item.values[gas.key] };
          });
      })
      .join("rect")
      .attr("x", 0)
      .attr("y", function (item) { return yGas(item.gas.key); })
      .attr("width", function (item) { return x(item.value); })
      .attr("height", yGas.bandwidth())
      .attr("fill", function (item) { return item.gas.color; })
      .append("title")
      .text(function (item) {
        return `${item.gas.label}: ${d3.format(",.2f")(item.value)}`;
      });

    bars.selectAll(".bar-value")
      .data(function (item) {
        return gases
          .filter(function (gas) { return Number.isFinite(item.values[gas.key]); })
          .map(function (gas) {
            return { gas: gas, value: item.values[gas.key] };
          });
      })
      .join("text")
      .attr("class", "bar-value")
      .attr("x", function (item) { return x(item.value) + 6; })
      .attr("y", function (item) {
        return yGas(item.gas.key) + yGas.bandwidth() / 2;
      })
      .attr("dy", "0.35em")
      .text(function (item) { return d3.format(",.0f")(item.value); });

    svg.append("text")
      .attr("class", "chart-axis-label")
      .attr("x", margin.left + plotWidth / 2)
      .attr("y", height - 12)
      .attr("text-anchor", "middle")
      .text("Reported value (dataset units)");
  })
  .catch(function (error) {
    console.error("Could not load the greenhouse gas emissions data.", error);
    status.text("The emissions data could not be loaded. Check that the page is served from the project directory.");
  });