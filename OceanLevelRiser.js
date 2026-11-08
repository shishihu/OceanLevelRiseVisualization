// Leaflet displays the map. Elevation tiles encode terrain heights as RGB.
// Decoded elevations are retained so moving the slider requires no new download.
const map = L.map("map").setView([20, 0], 2);

L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  minZoom: 3,
  maxZoom: 25,
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

let seaLevel = 0;
const loadedTiles = new Set();

// Redraw one elevation tile using the current sea level.
function paintTile(tile) {
  const context = tile.getContext("2d");
  const output = context.createImageData(256, 256);
  const elevations = tile.elevations;

  for (let pixel = 0; pixel < elevations.length; pixel++) {
    const index = pixel * 4;
    if (elevations[pixel] <= seaLevel) {
      output.data[index] = 0;
      output.data[index + 1] = 120;
      output.data[index + 2] = 255;
      output.data[index + 3] = 150;
    }
    // Other pixels remain transparent.
  }

  context.putImageData(output, 0, 0);
}

const ElevationOverlay = L.GridLayer.extend({
  createTile: function (coords, done) {
    const tile = document.createElement("canvas");
    tile.width = 256;
    tile.height = 256;
    const image = new Image();
    image.crossOrigin = "anonymous";

    image.onload = function () {
      try {
        const context = tile.getContext("2d", {
          willReadFrequently: true
        });

        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, 256, 256).data;
        tile.elevations = new Float32Array(256 * 256);

        for (let pixel = 0; pixel < tile.elevations.length; pixel++) {
          const index = pixel * 4;
          const red = pixels[index];
          const green = pixels[index + 1];
          const blue = pixels[index + 2];
          // Decode Terrarium RGB values into elevation in meters.
          tile.elevations[pixel] = red * 256 + green + blue / 256 - 32768;
        }

        if (!tile.discarded) {
          loadedTiles.add(tile);
          paintTile(tile);
        }

        done(null, tile);
      } catch (error) {
        done(error, tile);
      }
    };

    image.onerror = function () {
      done(new Error("Elevation tile failed to load"), tile);
    };

    image.src = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/" +
      `${coords.z}/${coords.x}/${coords.y}.png`;
    return tile;
  }
});

const elevationOverlay = new ElevationOverlay({
  tileSize: 256,
  maxZoom: 15,
  attribution:
    'Elevation: <a href="https://registry.opendata.aws/terrain-tiles/">' +
    'Mapzen Terrain Tiles</a>'
});

// Remove tiles that Leaflet no longer retains.
elevationOverlay.on("tileunload", function (event) {
  event.tile.discarded = true;
  loadedTiles.delete(event.tile);
});

elevationOverlay.on("tileerror", function () {
  document.getElementById("status").textContent =
    "Some elevation tiles could not load.";
});

elevationOverlay.addTo(map);


const FFInput = document.getElementById("fossil-energy");
const SEInput = document.getElementById("solar-energy");
const WEInput = document.getElementById("wind-energy");
const NEInput = document.getElementById("nuclear-energy");
const label = document.getElementById("level-label");
let pendingFrame = null;

//2nd map values
const userLevelTab = document.getElementById("user-level-tab");
const constantLevelTab = document.getElementById("constant-level-tab");

//const referenceLevelMeters = 1.0; // Placeholder reference value in meters. Change this when additional data has been found.
const referenceLevelMeters = calculateSeaLevel(19782427.5, 13188285, 13188285, 6594142.5) //some explanation for this number done in stuff document
let selectedLevelSource = document.body.dataset.levelSource || "user";
let userLevelMeters = 0;

// Display the value associated with the selected button.
function displaySelectedLevel() {
  const level = selectedLevelSource === "user" ? userLevelMeters : referenceLevelMeters;
  updateMapLevel(level);
}

function selectLevelSource(source) {
  selectedLevelSource = source;

  userLevelTab.setAttribute("aria-pressed", String(source === "user"));
  constantLevelTab.setAttribute("aria-pressed", String(source === "reference"));

  displaySelectedLevel();
}

userLevelTab.addEventListener("click", function () {
  selectLevelSource("user");
});

constantLevelTab.addEventListener("click", function () {
  selectLevelSource("reference");
});
//slider is deprecated since we made it read from the 4 input fields
/*slider.addEventListener("input", function () {
  seaLevel = Number(slider.value);
  label.textContent = `${seaLevel} m`;

  // Combine rapid slider events into one redraw per frame.
  if (pendingFrame === null) {
    pendingFrame = requestAnimationFrame(function () {
      loadedTiles.forEach(paintTile);
      pendingFrame = null;
    });
  }
});*/


function calcTempIncreaseFactor(fossilEnergy, solarEnergy, windEnergy,nuclearEnergy) {
  const actualTempIncreaseFactor = 4.5e-13;
  const carbonPerFossil = 609;
  const carbonPerSolar = 28.5;
  const carbonPerWind = 9.7;
  const carbonPerNuclear = 5.8;
  const carbonIncrease = (carbonPerFossil * fossilEnergy) + (carbonPerSolar * solarEnergy) + (carbonPerWind * windEnergy) + (carbonPerNuclear * nuclearEnergy);
  return carbonIncrease * actualTempIncreaseFactor;
}

function calculateSeaLevel(fossilEnergy, solarEnergy, windEnergy, nuclearEnergy) {
  let startingTemp = 15.0;
  const preIndustrialTemp = 13.5;

  const tempIncreaseFactor = calcTempIncreaseFactor(fossilEnergy, solarEnergy, windEnergy, nuclearEnergy);
  const seaIncreaseFactor = 3.4;
  let seaLevelMillimeters = 240; //current increase in sea level rise since pre-industrial levels, in mm
  const yearsUntil2100 = 74;

  for (let year = 0; year < yearsUntil2100; year++) {
    startingTemp += tempIncreaseFactor;
    seaLevelMillimeters += (startingTemp - preIndustrialTemp) * seaIncreaseFactor;
  }

  return seaLevelMillimeters / 1000;
}


// Update the label and schedule a redraw of the map.
function updateMapLevel(levelMeters) {
  seaLevel = levelMeters;
  label.textContent = `${seaLevel.toFixed(3)} m`;

  if (pendingFrame === null) {
    pendingFrame = requestAnimationFrame(function () {
      loadedTiles.forEach(paintTile);
      pendingFrame = null;
    });
  }
}
// Only initialize energy sliders on the user settings page.
if (FFInput && SEInput && WEInput && NEInput) {
  const TOTAL_ENERGY = 52_753_140;

  const energyInputs = [FFInput, SEInput, WEInput, NEInput];
  const energyOutputs = [document.getElementById("fossil-value"), document.getElementById("solar-value"), document.getElementById("wind-value"), document.getElementById("nuclear-value")];
  // Scale the HTML starting values to fill the total budget, while preserving their original proportions.
  const startingValues = energyInputs.map(input => Number(input.defaultValue));
  const startingTotal = startingValues.reduce((total, value) => total + value, 0);

  const energyValues = startingValues.map(value => Math.floor(value / startingTotal * TOTAL_ENERGY));


  // Assign any energy left over from rounding.
  energyValues[0] += TOTAL_ENERGY - energyValues.reduce((total, value) => total + value, 0);

  energyInputs.forEach(input => {
    input.max = TOTAL_ENERGY;
  });

  document.getElementById("energy-total").textContent = TOTAL_ENERGY.toLocaleString();

  function updateEnergyDisplay() {
    energyInputs.forEach((input, index) => {
      input.value = energyValues[index];

      const percentage = energyValues[index] / TOTAL_ENERGY * 100;

      energyOutputs[index].textContent =
        `${energyValues[index].toLocaleString()} GWh ` +
        `(${percentage.toFixed(1)}%)`;
    });

    userLevelMeters = calculateSeaLevel(...energyValues);

    displaySelectedLevel();
  }

  function redistributeEnergy(changedIndex) {
    const selectedValue = energyInputs[changedIndex].valueAsNumber;
    const remainingEnergy = TOTAL_ENERGY - selectedValue;

    const otherIndices = energyValues
      .map((value, index) => index)
      .filter(index => index !== changedIndex);

    const previousOtherTotal = otherIndices.reduce((total, index) => total + energyValues[index], 0);

    const allocations = otherIndices.map(index => {
      const proportion = previousOtherTotal > 0
        ? energyValues[index] / previousOtherTotal
        : 1 / otherIndices.length;

      const exactValue = remainingEnergy * proportion;
      const wholeValue = Math.floor(exactValue);

      return {
        index,
        value: wholeValue,
        fraction: exactValue - wholeValue
      };
    });

    const leftover = remainingEnergy - allocations.reduce((total, allocation) => total + allocation.value, 0);

    allocations.sort((a, b) => b.fraction - a.fraction);

    for (let i = 0; i < leftover; i++) {
      allocations[i].value++;
    }

    energyValues[changedIndex] = selectedValue;

    allocations.forEach(allocation => {
      energyValues[allocation.index] = allocation.value;
    });

    updateEnergyDisplay();
  }

  energyInputs.forEach((input, index) => {
    input.addEventListener("input", function () {
      redistributeEnergy(index);
    });
  });

  updateEnergyDisplay();
}

// Initialize the selected projection on either page.
selectLevelSource(selectedLevelSource);