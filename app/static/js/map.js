//Container & Content
const dataDiv = document.getElementById('data')
const filterContainer = document.querySelector('#filter-bar')
let content
const notification = document.querySelector('#notification')
//Geojsonlayer File
const geojsonFile = 'static/data/maritime_incidents_2024_fv.geojson'
let incidents; // incidents layer
//Arrays
const selectLabels = ['Casualty event', 'Casualty severity', 'Flag Administrations', 'Location', 'Date', 'Ship types']
const casualtyEvent = new Set();
const casualtySeverity = new Set();
const incidentLocation = new Set();
const incidentDate = new Set();
//Inputs
const casualtyEventSelect = document.querySelector('#event');
const casualtySeveritySelect = document.querySelector('#severity');
const incidentLocationSelect = document.querySelector('#location');
const fromDateInput = document.querySelector('#from-date')
const toDateInput = document.querySelector('#to-date')
let locationValue;
let severityValue;
let eventValue;
let fromDate
let toDate
fromDateInput.addEventListener("change", function() {
  fromDate = this.value
});
toDateInput.addEventListener("change", function() {
  toDate = this.value
});

//=========================== Map Conception=====================================================================================
var map = L.map('map').setView([35, -10], 6);
/*Remove zoom control*/
map.zoomControl.remove();

//Baselayers and opeanseamap overlayer
var Stadia_Outdoors = L.tileLayer('https://tiles.stadiamaps.com/tiles/outdoors/{z}/{x}/{y}{r}.{ext}', {
	minZoom: 0,
	maxZoom: 20,
	attribution: '',
	ext: 'png'
}).addTo(map);
var Stadia_AlidadeSatellite = L.tileLayer('https://tiles.stadiamaps.com/tiles/alidade_satellite/{z}/{x}/{y}{r}.{ext}', {
	minZoom: 0,
	maxZoom: 20,
	attribution: '',
	ext: 'jpg'
});
var OpenSeaMap = L.tileLayer('https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png', {
    attribution: 'Map data: &copy; <a href="http://www.openseamap.org">OpenSeaMap</a> contributors'
}).addTo(map);

//mousemove coordinates
const coordinates = document.getElementById("coordinates")
function onMapMove(e){
    let lat = e.latlng.lat
    let lng = e.latlng.lng
    coordinates.innerHTML = "";
    coordinates.innerHTML = `
 
    <p class='m-0 p-0'> <b> Lat: </b> ${lat} / <b> Lng: </b> ${lng}</p>

    `;
}
map.on('mousemove', onMapMove)

//Add marine incidents 2024 layer (Geojson layer)
geojsonLayer()

function geojsonLayer() {
  fetch(geojsonFile)
    .then(response => response.json())
    .then(geojsonData => {
      incidents = L.geoJSON(geojsonData, {
        // Filter
        filter: function (feature) {
          return filtredData(feature);
        },
        // Add marker
        pointToLayer: function (feature, latlng) {
          let fillColor = feature.properties.color || "#007BFF";
          return L.circleMarker(latlng, {
            radius: 8,
            fillColor: fillColor,
            color: "#fff",
            weight: 1,
            opacity: 1,
            fillOpacity: 0.8
          });
        },
        //Display data on data div
        onEachFeature: function (feature, layer) {
          layer.on('click', function () {
            var lat = layer._latlng.lat;
            var lng = layer._latlng.lng;
            if (feature.properties) {
              content = `
                <button id="copy" onclick="copyData()"><img class="svgv2" src="static/svg/copy.svg" alt=""></button><br>
                <button id="close" onclick="closeDiv()"><img class="svgv2" src="static/svg/close.svg" alt=""></button><br>
                <strong style="text-align: center; color: black;">Feature Properties:</strong><br>`;
              weatherContent = "";

              for (const [key, value] of Object.entries(feature.properties)) {
                if (key != "Reference" && key != "color" && key!= "Casualty event") {
                  content += `<strong>${key}:</strong> ${value}<br>`;
                }
                if (key == 'Date') {
                  marineWeather(lat, lng, `${value}`, dataDiv);
                }
              }
              dataDiv.classList.remove('remove');
              dataDiv.innerHTML = content;
            }
          });
        }
      }).addTo(map);

    // Check if no features passed the filter
      if (!incidents.getLayers().length) {
        alert("No features match your filter combination.");
      } else {
        map.fitBounds(incidents.getBounds());
        document.querySelector('#count-result').innerHTML = `<b>Number of incidents: </b> ${incidents.getLayers().length}`
      }
      layerControl();
      mesurementControl();
    })
    .catch(error => console.error('Error loading GeoJSON:', error));
}

//====================================Functions

// Filter data Function
function filtredData(feature) {
   locationValue      = incidentLocationSelect.value;
   severityValue      = casualtySeveritySelect.value;
   eventValue         = casualtyEventSelect.value; 
  // --- Individual matches 
  let locationMatch      = (locationValue === "all" || feature.properties.Location === locationValue);
  let eventMatch         = (eventValue === "all" || feature.properties['Casualty event'] === eventValue);
  let severityMatch      = (severityValue === "all" || feature.properties['Casualty severity'] === severityValue);

  // --- Date match 
  let dateMatch = true; // default = no restriction
  if (fromDate || toDate) {
    let featureDate = new Date(feature.properties.Date);

    if (fromDate && featureDate < new Date(fromDate)) {
      dateMatch = false;
    }
    if (toDate && featureDate > new Date(toDate)) {
      dateMatch = false;
    }
  }

  // Only keep features that satisfy ALL conditions
  return locationMatch && eventMatch && severityMatch && dateMatch;
}
// Layer control function
let layersControl
function layerControl(){
    var baseMaps = {
    "Stadia Outdoors": Stadia_Outdoors,
    "Stadia Alidade Satellite": Stadia_AlidadeSatellite
};
var overlayer = {
    "OpenSeaMap": OpenSeaMap,
    "incidents 2024": incidents
}

 layersControl = L.control.layers(baseMaps, overlayer).addTo(map);
}
// Function to apply filter
function applyFilter(){
   map.removeLayer(incidents);
   map.removeControl(measureControl);
   map.removeControl(layersControl);
    geojsonLayer()
} 
//Function to reset filter and map
function resetFilters() {
  // List of all select elements
  let selects = [
      casualtySeveritySelect,
      casualtyEventSelect,
      incidentLocationSelect
    ];

  // Reset each select to "all"
  selects.forEach(select => {
    if (select) {
      select.value = "all";
    }})
  // Reset date inputs too
  fromDateInput.value = "";
  toDateInput.value = "";
  applyFilter()
}

// Add the measurement control to the map
let measureControl
function mesurementControl(){
       measureControl = new L.Control.PolylineMeasure({
            position: 'topright',
            unit: 'metres',
            showBearings: true,
            clearMeasurementsOnStop: false,
            showClearControl: true,
            showUnitControl: true,
            measureControlTitleOn: 'Turn on PolylineMeasure',
            measureControlTitleOff: 'Turn off PolylineMeasure',
            measureControlLabel: '&#8614;',
            backgroundColor: '#2196F3',
            cursor: 'crosshair',
            clearControlTitle: 'Clear Measurements',
            unitControlTitle: {
                text: 'Change Units',
                metres: 'Meters',
                kilometres: 'Kilometers',
                feet: 'Feet',
                landmiles: 'Miles (Land)',
                nauticalmiles: 'Nautical Miles',
                yards: 'Yards',
                surveyfeet: 'Survey Feet',
                surveychains: 'Survey Chains',
                surveylinks: 'Survey Links',
                surveymiles: 'Survey Miles'
            }
  });
  
  measureControl.addTo(map);
}
// Close data container function
function closeDiv(){
    dataDiv.classList.add('remove')
    dataDiv.innerHTML = "";
}
// Copy function
function copyData() {
    // Copy to clipboard
    navigator.clipboard.writeText(dataDiv.innerText)
        .then(() => {
            showNotification()
            notification.classList.remove('remove-notification') 
           // setTimeout(addRemoveNotification, 2500)
        })
        .catch(err => {
            console.error("Error copying text: ", err);
        });
    }
function showNotification() {
      const notif = document.getElementById('notification');
      notif.classList.add('show');
      setTimeout(() => notif.classList.remove('show'), 3000);
    }


//Marine weather API
function marineWeather(lat, lng, date, container){
    const checkBox = document.querySelector('#marine-toggle')
    const url = `
    https://marine-api.open-meteo.com/v1/marine?latitude=${lat}&longitude=${lng}&daily=wind_wave_period_max,wave_period_max,wave_height_max,swell_wave_period_max,wave_direction_dominant,wind_wave_height_max,wind_wave_direction_dominant,wind_wave_peak_period_max,swell_wave_height_max,swell_wave_direction_dominant,swell_wave_peak_period_max&wind_speed_unit=kn&start_date=${date}&end_date=${date}
    `
    if(checkBox.checked){
            fetch(url)
            .then(response => response.json())
            .then(data => { 
                const daily = data.daily
                const dailyUnits = data.daily_units
                content += '<h3>Marine Weather: </h3>'
                for (let [key, value] of Object.entries(daily)) {
                    if (key !== 'time') {
                        let valueUnits = dailyUnits[key] || ''; // match units by same key
                        content += `<p> <strong>${key}: </strong> ${value} ${valueUnits}</p>`
                    }
                }
                container.innerHTML = content
            }).catch(error => console.error('Error loading Marine Weather Data:', error));
    }
}


//======================= Prevent map dragging & zoom when interacting with div contents
const footerBar = document.querySelector('#footer-bar')
//const infoBtn = document.querySelector('#info-btn')
const containers = [dataDiv, filterContainer, footerBar]
preventDragging()
function preventDragging(){
    containers.forEach(container => {
        L.DomEvent.disableScrollPropagation(container);
        L.DomEvent.disableClickPropagation(container);
    })
}

//===============================================================Select values
//Fetch values
fetch(geojsonFile)
  .then(response => response.json())
  .then(data => {
    features = data.features
    features.forEach((feature) => {
        selectLabels.forEach((label) => {
           // console.log(feature.properties[label])
           if(label == 'Casualty event'){
            casualtyEvent.add(feature.properties[label])
           }
            if(label == 'Casualty severity'){
            casualtySeverity.add(feature.properties[label])
           }
            if(label == 'Location'){
            incidentLocation.add(feature.properties[label])
           }        
        })
    });
    
    selectValues(casualtyEvent, casualtyEventSelect)
    selectValues(casualtySeverity, casualtySeveritySelect)
    selectValues(incidentLocation, incidentLocationSelect)
  }).catch(error => console.error('Error loading values:', error));

// Insert values as options in the select input
function selectValues(array, select){
    // Convert to array and sort alphabetically
    sortedArray = [...array].sort((a, b) => 
        a.localeCompare(b, undefined, { sensitivity: 'base' })
    );
    //Insert values
    sortedArray.forEach(value => {
    const option = document.createElement("option");
    option.value = value;  
    option.textContent = value;  
    select.appendChild(option);
});
}





