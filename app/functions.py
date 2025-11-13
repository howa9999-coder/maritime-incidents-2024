import pandas as pd
import plotly.express as px
import folium
import os
from app import app

#filtered_df = df[(df['date'] >= start_date) & (df['date'] <= end_date)]

file_path = os.path.join(
    app.root_path, 
    'static', 
    'data', 
    'maritime_incidents_2024_fv.xlsx'
    )
def data(file_path, start_month, end_month):
    start_month = int(start_month)
    end_month = int(end_month)
    #====================================Filtred DataFrame
    df = pd.read_excel(file_path)
    df_copy= df.copy()
    df_copy['Date'] = pd.to_datetime(df_copy['Date'])
    df_copy['Month'] = df_copy['Date'].dt.month
    filtered_df = df_copy[(df_copy['Month'] >= start_month) & (df_copy['Month'] <= end_month)]
    #=====================================Cards
    #Total incidents
    total_incidents= filtered_df.shape[0]
    #Ships involved
    filtered_df_copy= filtered_df.copy()
    filtered_df_copy['ship_involved']= filtered_df_copy['Ships involved'].str.split(',')
    filtered_df_copy= filtered_df_copy.explode('ship_involved')
    ships_involved= filtered_df_copy['ship_involved'].nunique()
    #Flag Administration
    filtered_df_copy['flag_administrations']= filtered_df['Flag Administrations'].str.split(',')
    filtered_df_copy= filtered_df_copy.explode('flag_administrations')
    flag_administration= filtered_df_copy['flag_administrations'].str.strip().nunique()
    #=====================================Charts
    #Incidents by month
    filtered_df_date = filtered_df.set_index('Date')
    monthly_df = filtered_df_date.resample('MS').size().reset_index(name='count') 
    fig = px.line(monthly_df, 
              x='Date', 
              y='count', 
              markers=True)
    fig.update_layout(
        xaxis_title='Month',
        yaxis_title='Count',
        xaxis=dict(dtick='M1', tickformat='%b %Y', tickangle=45)
    )
    incident_month_chart= fig.to_html(full_html=False, include_plotlyjs='cdn', config={'displayModeBar': False})
    #Casualty severity
    my_category= ['Marine incident', 'Very serious marine casualty', 'Marine casualty']
    filtered_df['Casualty severity']= pd.Categorical(filtered_df['Casualty severity'], categories=my_category, ordered= True )
    color_map = {
        'Marine incident': '#FFD700',      # blue
        'Very serious marine casualty': '#DC143C',     # orange
        'Marine casualty': '#1E90FF'   # green
    }
    fig = px.pie(
    filtered_df,
    names='Casualty severity',
    color='Casualty severity',                      # map colors by category
    color_discrete_map=color_map            # assign specific colors
    )
    fig.update_layout(
        showlegend=False
    )
    fig.update_traces(textinfo='percent')
    casualty_severity_chart= fig.to_html(full_html=False, include_plotlyjs='cdn', config={'displayModeBar': False})
    #Casualty Severity by Event    
    filtered_df['Casualty event'] = filtered_df['Casualty event (description)'].str.split('-').str[0]
    fig = px.bar(
        filtered_df,
        x='Casualty event',          # x-axis categories
        color='Casualty severity',   # segments inside the bar
        color_discrete_map=color_map,
        text_auto=False               # optional: show counts
    )

    fig.update_layout(
        barmode='stack',             # stack segments inside each bar
        xaxis_title='Casualty Event',
        yaxis_title='Count',
        showlegend=False
    )
    casualty_severity_by_event_chart= fig.to_html(full_html=False, include_plotlyjs='cdn', config={'displayModeBar': False})
    data_dict = {
        'color_map': color_map,
        'total_incidents': total_incidents,
        'ships_involved': ships_involved,
        'flag_administration': flag_administration,
        'incident_month_chart': incident_month_chart,
        'casualty_severity_chart':casualty_severity_chart,
        'casualty_severity_by_event_chart':casualty_severity_by_event_chart
        
    }
    return data_dict

#Function to make the map based on dataframe
def map_function(file_path, start_month, end_month):
    start_month = int(start_month)
    end_month = int(end_month)
    #====================================Filtred DataFrame
    df = pd.read_excel(file_path)
    df_copy= df.copy()
    df_copy['Date'] = pd.to_datetime(df_copy['Date'])
    df_copy['Month'] = df_copy['Date'].dt.month
    filtered_df = df_copy[(df_copy['Month'] >= start_month) & (df_copy['Month'] <= end_month)]
    # Create the base map
    # Create base map
    m = folium.Map(
        zoom_start=4,
        zoom_control=False,   # remove + / - buttons
        scrollWheelZoom=False,  # disable zoom by scroll
        dragging=False,         # disable moving the map
        doubleClickZoom=False,  # disable double-click zoom
        touchZoom=False         # disable pinch zoom on touch devices
    )
    # Add points
    # Add markers using the color column from Excel
    for _, row in filtered_df.iterrows():
        color = row.get('color', '#808080')  # default gray if missing

        folium.CircleMarker(
            location=[row['latitude'], row['longitude']],
            radius=6,
            color=color,
            fill=True,
            fill_color=color,
            fill_opacity=0.8
        ).add_to(m)
            # ✅ Fit map bounds to all points
    if not filtered_df.empty:
        bounds = [
            [filtered_df['latitude'].min(), filtered_df['longitude'].min()],
            [filtered_df['latitude'].max(), filtered_df['longitude'].max()]
        ]
        m.fit_bounds(bounds)

    # Save the map to HTML
    return m._repr_html_()

