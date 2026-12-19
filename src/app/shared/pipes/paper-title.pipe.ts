import { Pipe, PipeTransform } from "@angular/core";
import { Paper } from "../../lib/types";

@Pipe({ name: 'paperTitle', standalone: true })
export class PaperTitlePipe implements PipeTransform {
  transform (paper: Paper): string {
    let result = '';
    const student = paper.enrollment?.user;
    if(student) {
      result += `${student.lastName} ${student.firstName}, `;
    }
    result += paper.title;
    return result;
  }
}
