-- Expected table: employees
SELECT COUNT(*) AS employees, SUM(CASE WHEN attrition=1 THEN 1 ELSE 0 END) AS leavers,
       ROUND(100.0*AVG(CASE WHEN attrition=1 THEN 1.0 ELSE 0.0 END),2) AS attrition_rate_pct
FROM employees;

SELECT department, COUNT(*) AS employees,
       ROUND(100.0*AVG(CASE WHEN attrition=1 THEN 1.0 ELSE 0.0 END),2) AS attrition_rate_pct
FROM employees GROUP BY department ORDER BY attrition_rate_pct DESC;

SELECT overtime, satisfaction, COUNT(*) AS employees,
       AVG(CASE WHEN attrition=1 THEN 1.0 ELSE 0.0 END) AS attrition_rate
FROM employees GROUP BY overtime, satisfaction ORDER BY attrition_rate DESC;

SELECT CASE WHEN tenure_years<2 THEN '0-1 years' WHEN tenure_years<5 THEN '2-4 years'
            WHEN tenure_years<10 THEN '5-9 years' ELSE '10+ years' END AS tenure_band,
       COUNT(*) AS employees, AVG(CASE WHEN attrition=1 THEN 1.0 ELSE 0.0 END) AS attrition_rate
FROM employees GROUP BY 1 ORDER BY 1;