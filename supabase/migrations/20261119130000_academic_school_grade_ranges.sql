ALTER TABLE public.schools DROP CONSTRAINT schools_level_check,
    ADD CONSTRAINT schools_level_check CHECK (level IN (
        'primary', 'middle', 'high', 'primary_middle', 'primary_high', 'combined', 'primary_middle_high'
    ));

ALTER TABLE public.grade_levels DROP CONSTRAINT grade_levels_grade_number_check,
    ADD CONSTRAINT grade_levels_grade_number_check CHECK (grade_number BETWEEN 1 AND 12);
