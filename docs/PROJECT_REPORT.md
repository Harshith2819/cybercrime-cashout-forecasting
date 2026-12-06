# Cybercrime Cash Out Location Forecasting Project Report

## Abstract

This project develops an academic decision-support prototype that ranks geographic cells by likely next-day cash-out activity using supplied event history, location attributes and supervised learning. The work demonstrates preprocessing, classification, regression, explainability, time-aware evaluation and web deployment. The event data are synthetic, so outputs are for coursework and model evaluation only.

## Problem Statement

Financial cybercrime investigations may need to prioritise areas for review when resources are limited. The prototype estimates activity patterns from time, amount, category and geographic cell attributes, then presents ranked aggregate cells rather than identifying individuals.

## Objectives

- Prepare time-stamped event data for supervised learning.
- Predict whether a cell will have an event and estimate its event count.
- Compare models with time-ordered holdout metrics.
- Provide explainable outputs, reporting and a web interface.

## Dataset and Limitations

The main dataset contains 24,222 synthetic event records and a 145-row geographic-cell reference table. A state-level India context CSV is used only for background. Synthetic data cannot validate claims about real crime patterns, people, banks or ATM locations.

## Methodology

The feature set includes previous-day activity, trailing seven-day activity, trailing amount, historic hour pattern, weekday, latitude, longitude, ATM count and cell tier. The project uses chronological training/testing to prevent future information entering training features.

## Models and Evaluation

Logistic Regression and Random Forest provide classification baselines. HistGradientBoostingClassifier is the main classifier. RandomForestRegressor estimates next-day count. Evaluation includes PR-AUC, ROC-AUC, precision, recall, F1-score and MAE. The executed notebook produces final values from the local data.

## Explainability

Permutation importance, SHAP and LIME are included to explain global feature influence and individual scenario context. These tools explain model behaviour; they do not prove causation.

## Ethics and Responsible Use

The prototype must not be used for automated enforcement, surveillance, or individual accusations. A real deployment requires lawful data collection, review, security controls, performance monitoring, bias checks and human oversight.

## Conclusion and Future Scope

The project delivers a reproducible supervised-learning workflow and deployable dashboard. Future work includes verified real data, persistent MySQL storage, formal calibration analysis, drift monitoring and controlled field evaluation.
