package com.minierp.backend.domain.attendance.repository;

import com.minierp.backend.global.persistence.SqlStore;
import com.minierp.backend.global.permission.ScopeFilter;
import java.time.LocalDate;
import static com.minierp.backend.global.persistence.SqlStore.map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;
import java.util.*;

@Repository
@RequiredArgsConstructor
public class AttendanceMonthlyQuery {
    private final SqlStore db;
    public String sql(String scope) {
        return """
          WITH RECURSIVE dates(work_date) AS (
            SELECT CAST(:start AS DATE) UNION ALL SELECT work_date+1 FROM dates WHERE work_date<:end
          ), selected_users AS (
            SELECT u.* FROM users u WHERE
            (u.status<>'RETIRED' OR u.retired_date>:start OR (u.retired_date IS NULL AND EXISTS(
              SELECT 1 FROM attendances old WHERE old.user_id=u.id AND old.work_date BETWEEN :start AND :end))) AND
          """ + scope + """
          )
          SELECT dates.work_date AS cell_date,u.id AS user_id,u.user_name,p.name AS title,d.name AS department,
            COALESCE(u.hire_date,DATE(u.created_at)) AS employed_from,u.retired_date,
            h.name AS holiday_name,CASE WHEN EXTRACT(ISODOW FROM dates.work_date) IN (6,7) OR h.id IS NOT NULL THEN 'HOLIDAY' ELSE 'WORKDAY' END AS calendar_type,
            a.clock_in_at,a.clock_out_at,a.in_result,a.out_result,COALESCE(a.absent,false) AS absent,
            COALESCE(a.day_type,CASE WHEN EXTRACT(ISODOW FROM dates.work_date) IN (6,7) OR h.id IS NOT NULL THEN 'HOLIDAY'
              WHEN l.leave_type IN ('HALF_AM','HALF_PM') THEN l.leave_type WHEN l.document_id IS NOT NULL THEN 'LEAVE' ELSE 'WORKDAY' END) AS day_type
          FROM dates LEFT JOIN selected_users u ON 1=1
          LEFT JOIN positions p ON p.id=u.position_id LEFT JOIN departments d ON d.id=u.department_id
          LEFT JOIN holidays h ON h.holiday_date=dates.work_date
          LEFT JOIN attendances a ON a.user_id=u.id AND a.work_date=dates.work_date
          LEFT JOIN leave_requests l ON l.document_id=(
            SELECT MIN(ld.id) FROM leave_requests lr JOIN approval_documents ld ON ld.id=lr.document_id
            WHERE ld.drafter_id=u.id AND ld.status='APPROVED' AND lr.start_date<=dates.work_date AND lr.end_date>=dates.work_date)
          ORDER BY u.user_name COLLATE workflow_name_order,u.id,dates.work_date
          """;
    }

    public List<Map<String, Object>> findMonthly(
            LocalDate start,
            LocalDate end,
            ScopeFilter scope,
            List<Long> departments) {
        var args = map("start", start, "end", end);
        String where = scope.predicate("u", args);
        if (departments != null) {
            args.put("departments", departments);
            where += " AND u.department_id IN (:departments)";
        }
        return db.rows(sql(where), args);
    }
}
