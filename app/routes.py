from flask import render_template, request, session
import plotly.express as px
import pandas as pd
import os
import re
import io, base64
from app import app
import plotly.express as px
from app.functions import data, map_function

# Define a Flask route '/practice' that handles both GET and POST requests
file_path = os.path.join(
    app.root_path, 
    'static', 
    'data', 
    'maritime_incidents_2024_fv.xlsx'
    )
@app.route('/', methods=['GET', 'POST'])
def dashboard():
    # Default values (if session empty)
    start_month = session.get('start_month', 1)
    end_month = session.get('end_month', 12)
    data_dict = data(file_path, start_month, end_month)
    map_html = map_function(file_path, start_month, end_month)

    if request.method == 'POST':
        start_month = request.form.get('startMonth')
        end_month = request.form.get('endMonth')
        # Save to session
        session['start_month'] = start_month
        session['end_month'] = end_month
        data_dict = data(file_path, start_month, end_month)
        map_html = map_function(file_path, start_month, end_month)
    
    
    return (render_template('dashboard.htm', 
                            data_dict = data_dict, 
                            start_month= start_month, 
                            end_month=end_month,
                            map_html=map_html))




@app.route("/map")
def map():
    return render_template("map.htm" )
