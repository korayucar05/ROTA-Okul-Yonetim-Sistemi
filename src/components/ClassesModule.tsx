import React from "react";
import CourseModule, { CourseModuleProps } from "./CourseModule";

export default function ClassesModule(props: CourseModuleProps) {
  return <CourseModule {...props} displayMode="classes" />;
}
