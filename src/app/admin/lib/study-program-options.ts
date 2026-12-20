import { map, Observable } from 'rxjs';
import { Domain } from '../../lib/types';
import { Option } from '../../shared/table/table.component';

/** Options of a table filter with the study programs of a domain */
export function getStudyProgramOptions(domains$: Observable<Domain[]>, domainId: number): Observable<Option<number>[]> {
  return domains$.pipe(map(domains => (
    domains.find(domain => domain.id === domainId)?.studyPrograms || []
  ).map(({ id, name, studyForm }) => ({ label: `${name} (${studyForm.toLocaleUpperCase()})`, value: id }))));
}
