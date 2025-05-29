export function transformPredictorAttribute(input: string) {
    return input
      .split('/')
      .filter(Boolean) // removes empty strings from leading slash
      .map(segment => 
        segment
          .split('_')
          .map(word => 
            word === '&' ? '&' : word.charAt(0).toUpperCase() + word.slice(1)
          )
          .join(' ')
      )
      .join(' > ');
  }
  