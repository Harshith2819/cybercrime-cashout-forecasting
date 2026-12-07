# Notebook Workflow

Run `01_cashout_forecasting_workflow.ipynb` as the main reproducible notebook. Its sections cover:

1. EDA and data-quality checks
2. Preprocessing and temporal/geographic feature engineering
3. Classification model training and comparison
4. Regression model evaluation
5. Hyperparameter tuning with time-aware validation
6. SHAP and LIME explainability
7. ARIMA/SARIMA time-series extension
8. Final conclusions and limitations

For submission, export the executed notebook as HTML/PDF after running every cell locally.

## Install notebook packages

From the project root, run:

```powershell
& "C:\Users\Harshith\AppData\Local\Python\pythoncore-3.14-64\python.exe" -m pip install -r requirements-notebook.txt
```

Then restart the Jupyter kernel and run the notebook from the project root. In VS Code, select the same Python interpreter shown in the command above. The first cell should then import `seaborn` successfully.
