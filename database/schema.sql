CREATE DATABASE IF NOT EXISTS cybercrime_forecasting;
USE cybercrime_forecasting;

CREATE TABLE uploaded_datasets (id INT AUTO_INCREMENT PRIMARY KEY, filename VARCHAR(255) NOT NULL, rows_count INT NOT NULL, columns_json JSON, health_score DECIMAL(5,2), uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE predictions (id BIGINT AUTO_INCREMENT PRIMARY KEY, cell_id INT, forecast_date DATE NOT NULL, risk_probability DECIMAL(6,5), expected_event_count DECIMAL(10,2), severity ENUM('Low','Medium','High'), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE alerts (id BIGINT AUTO_INCREMENT PRIMARY KEY, prediction_id BIGINT, threshold_value DECIMAL(5,2), status ENUM('new','reviewed','useful','not_useful') DEFAULT 'new', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(prediction_id) REFERENCES predictions(id));
