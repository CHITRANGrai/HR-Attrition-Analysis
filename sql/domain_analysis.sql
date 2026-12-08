-- HR Attrition Analytics | PostgreSQL
-- Source table: employees; columns documented in README.

SELECT department, COUNT(*) AS headcount, SUM(attrition) AS exits, AVG(attrition::numeric) AS attrition_rate FROM employees GROUP BY department ORDER BY attrition_rate DESC;

SELECT CASE WHEN tenure_years<2 THEN '0-1' WHEN tenure_years<5 THEN '2-4' WHEN tenure_years<10 THEN '5-9' ELSE '10+' END AS tenure_band, COUNT(*) AS headcount, AVG(attrition::numeric) AS attrition_rate FROM employees GROUP BY 1 ORDER BY 1;

SELECT satisfaction,overtime,COUNT(*) AS employees,AVG(attrition::numeric) AS attrition_rate FROM employees GROUP BY 1,2 ORDER BY 1,2;

SELECT job_role,COUNT(*) AS headcount,AVG(monthly_income) AS avg_income,AVG(attrition::numeric) AS attrition_rate FROM employees GROUP BY job_role ORDER BY attrition_rate DESC;
