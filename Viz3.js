const json = {
    "$schema": "https://vega.github.io/schema/vega-lite/v6.json",
    "title": "Emissions by energy source",
    "width": 600,
    "height": 400,

    "data": {
        "url": "CSVFiles/CO2ByEnergySource.csv",
        "format": {
            "type": "csv",
            "parse": {
                "fossil_fuels": "number",
                "solar": "number",
                "wind": "number",
                "nuclear": "number"
            }
        }
    },

    "transform": [
        {
            "fold": ["fossil_fuels", "solar", "wind", "nuclear"],
            "as": ["source", "emissions"]
        },
        {
            "calculate":
                "datum.source === 'fossil_fuels' ? 'Fossil fuels' : " +
                "datum.source === 'solar' ? 'Solar' : " +
                "datum.source === 'wind' ? 'Wind' : 'Nuclear'",
            "as": "sourceLabel"
        }
    ],

    "mark": {
        "type": "bar",
        "cornerRadiusTopLeft": 4,
        "cornerRadiusTopRight": 4
    },

    "encoding": {
        "x": {
            "field": "sourceLabel",
            "type": "nominal",
            "title": "Energy source",
            "sort": ["Fossil fuels", "Solar", "Wind", "Nuclear"],
            "axis": { "labelAngle": 0 }
        },

        "y": {
            "field": "emissions",
            "type": "quantitative",
            "title": "Emissions (tons/GWh)",
            "scale": {
                "type": "linear",
                "zero": true
            }
        },

        "y2": { "datum": 0 },

        "color": {
            "field": "sourceLabel",
            "type": "nominal",
            "scale": {
                "domain": ["Fossil fuels", "Solar", "Wind", "Nuclear"],
                "range": ["#666666", "#E6AC22", "#58A879", "#638BC4"]
            },
            "legend": null
        },

        "tooltip": [
            {
                "field": "sourceLabel",
                "type": "nominal",
                "title": "Energy source"
            },
            {
                "field": "emissions",
                "type": "quantitative",
                "title": "Emissions (tons/GWh)",
                "format": ".1f"
            }
        ]
    },

    "background": "lightyellow",

    "config": {
        "view": {
            "fill": "white",
            "stroke": "#999"
        }
    }
};

vegaEmbed("#vis", json).catch(error =>
    console.error("Could not render Viz3:", error)
);